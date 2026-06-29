import { Router, Response } from 'express'
import prisma from '../db'
import { authMiddleware, AuthRequest } from '../middleware/auth'
import { getWechatCodeSession } from '../services/wechatMiniProgram'
import {
  createWechatJsapiOrder,
  moneyToCents,
  parseWechatPayNotification,
  parseWechatPayNotificationResource,
  queryWechatTransactionByOutTradeNo,
  WechatTransaction
} from '../services/wechatPay'

const router = Router()

const generatePaymentNo = () => {
  const date = new Date()
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '')
  const random = Math.random().toString(36).slice(-8).toUpperCase()
  return `PAY${dateStr}${random}`
}

router.post('/create', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const orderId = String(req.body.orderId || '').trim()
    const method = String(req.body.method || 'wechat')

    if (method !== 'wechat') {
      return res.status(400).json({ error: '当前仅支持微信支付' })
    }

    if (!orderId) {
      return res.status(400).json({ error: '缺少订单 ID' })
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        merchant: true,
        room: true,
        payment: true
      }
    })

    if (!order) {
      return res.status(404).json({ error: '订单不存在' })
    }

    if (order.userId !== req.userId) {
      return res.status(403).json({ error: '无权支付此订单' })
    }

    if (order.status !== 'PENDING_PAYMENT') {
      return res.status(400).json({ error: '该订单状态不允许支付' })
    }

    if (order.roomId) {
      const occupiedOrder = await prisma.order.findFirst({
        where: {
          id: { not: order.id },
          roomId: order.roomId,
          scheduledDate: order.scheduledDate,
          startTime: { lt: order.endTime },
          endTime: { gt: order.startTime },
          status: { in: ['PENDING_CHECKIN', 'ONGOING'] }
        }
      })

      if (occupiedOrder) {
        return res.status(400).json({ error: '该时间段已被预约' })
      }
    }

    const openid = await resolvePayerOpenid(req)
    const amountCents = moneyToCents(order.finalPrice)
    const payment = await ensurePendingOrderPayment(order.id, req.userId!, order.finalPrice)
    const payOrder = await createWechatJsapiOrder({
      description: `${order.merchant.name}-${order.room?.name || '房间预约'}`,
      outTradeNo: payment.paymentNo,
      amountCents,
      payerOpenid: openid,
      attach: JSON.stringify({ orderId: order.id, paymentId: payment.id })
    })

    res.status(201).json({
      paymentId: payment.id,
      paymentNo: payment.paymentNo,
      amount: payment.amount,
      payParams: payOrder.payParams
    })
  } catch (error: any) {
    console.error(error)
    const status = /未配置|openid|code|微信登录/.test(error.message || '') ? 400 : 500
    res.status(status).json({ error: error.message || '创建支付失败' })
  }
})

router.post('/wechat/confirm', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const paymentId = String(req.body.paymentId || '').trim()
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: { order: true }
    })

    if (!payment || !payment.order) {
      return res.status(404).json({ error: '支付记录不存在' })
    }

    if (payment.userId !== req.userId) {
      return res.status(403).json({ error: '无权操作此支付' })
    }

    if (payment.status === 'paid') {
      return res.json({ isPaid: true, payment, order: payment.order })
    }

    const transaction = await queryWechatTransactionByOutTradeNo(payment.paymentNo)
    if (transaction.trade_state !== 'SUCCESS') {
      return res.status(400).json({ error: transaction.trade_state_desc || '微信支付尚未完成' })
    }

    const updated = await markWechatPaymentPaid(transaction)
    res.json({ isPaid: true, ...updated })
  } catch (error: any) {
    console.error(error)
    res.status(500).json({ error: error.message || '确认支付失败' })
  }
})

router.post('/wechat/notify', async (req, res: Response) => {
  try {
    const rawBody = (req as any).rawBody || Buffer.from(JSON.stringify(req.body || {}))
    let eventType: string | undefined
    let transaction: WechatTransaction

    try {
      const parsed = await parseWechatPayNotification(req.headers, rawBody)
      eventType = parsed.eventType
      transaction = parsed.transaction
    } catch (error) {
      console.warn('微信支付通知验签失败，改用微信查单确认支付结果', error)
      const parsed = parseWechatPayNotificationResource(rawBody)
      eventType = parsed.eventType

      const paymentNo = String(parsed.transaction.out_trade_no || '').trim()
      if (!paymentNo) {
        throw error
      }

      transaction = await queryWechatTransactionByOutTradeNo(paymentNo)
      eventType = undefined
    }

    if (eventType === 'TRANSACTION.SUCCESS' || transaction.trade_state === 'SUCCESS') {
      await markWechatPaymentPaid(transaction)
    }

    res.json({ code: 'SUCCESS', message: '成功' })
  } catch (error) {
    console.error(error)
    res.status(500).json({ code: 'FAIL', message: '失败' })
  }
})

router.post('/mock-pay', authMiddleware, async (req: AuthRequest, res: Response) => {
  if (process.env.ENABLE_MOCK_PAY !== 'true' || process.env.NODE_ENV === 'production') {
    return res.status(404).json({ error: 'mock 支付未启用' })
  }

  try {
    const { paymentId } = req.body
    
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: { order: true }
    })
    
    if (!payment) {
      return res.status(404).json({ error: '支付记录不存在' })
    }
    
    if (payment.userId !== req.userId) {
      return res.status(403).json({ error: '无权操作此支付' })
    }
    
    if (payment.status !== 'pending') {
      return res.status(400).json({ error: '该支付已处理' })
    }
    
    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: paymentId },
        data: {
          status: 'paid',
          paidAt: new Date(),
          transactionId: `MOCK${Date.now()}`
        }
      })
      
      if (payment.orderId && payment.order) {
        await tx.order.update({
          where: { id: payment.orderId },
          data: { status: 'PENDING_CHECKIN' }
        })
      }
    })
    
    const updatedPayment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: { order: true }
    })
    
    res.json(updatedPayment)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '支付失败' })
  }
})

router.get('/my/list', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { status, page = 1, limit = 10 } = req.query
    
    const where: any = { userId: req.userId }
    if (status) {
      where.status = status
    }
    
    const payments = await prisma.payment.findMany({
      where,
      include: {
        order: {
          include: {
            merchant: {
              select: { id: true, name: true }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit)
    })
    
    const total = await prisma.payment.count({ where })
    
    res.json({
      payments,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取支付列表失败' })
  }
})

router.get('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    
    const payment = await prisma.payment.findUnique({
      where: { id },
      include: {
        order: {
          include: {
            merchant: true,
            room: true
          }
        }
      }
    })
    
    if (!payment) {
      return res.status(404).json({ error: '支付记录不存在' })
    }
    
    if (payment.userId !== req.userId) {
      return res.status(403).json({ error: '无权查看此支付' })
    }
    
    res.json(payment)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取支付信息失败' })
  }
})

async function resolvePayerOpenid(req: AuthRequest) {
  if (req.user?.openid) {
    return req.user.openid as string
  }

  const wechatCode = String(req.body.wechatCode || '').trim()
  if (!wechatCode) {
    throw new Error('请在小程序内登录微信后再支付')
  }

  const session = await getWechatCodeSession(wechatCode)
  return session.openid
}

async function ensurePendingOrderPayment(orderId: string, userId: string, amount: number) {
  const existing = await prisma.payment.findUnique({
    where: { orderId }
  })

  if (existing) {
    if (existing.status === 'paid') {
      throw new Error('该订单已支付')
    }

    if (existing.userId !== userId) {
      throw new Error('支付记录用户不匹配')
    }

    return prisma.payment.update({
      where: { id: existing.id },
      data: {
        paymentNo: generatePaymentNo(),
        amount,
        method: 'wechat',
        status: 'pending',
        transactionId: null,
        paidAt: null
      }
    })
  }

  return prisma.payment.create({
    data: {
      paymentNo: generatePaymentNo(),
      userId,
      orderId,
      amount,
      type: 'order',
      method: 'wechat',
      status: 'pending'
    }
  })
}

async function markWechatPaymentPaid(transaction: WechatTransaction) {
  const paymentNo = String(transaction.out_trade_no || '').trim()
  if (!paymentNo) {
    throw new Error('微信支付结果缺少商户支付单号')
  }

  const payment = await prisma.payment.findUnique({
    where: { paymentNo },
    include: { order: true }
  })

  if (!payment || !payment.orderId || !payment.order) {
    throw new Error('支付记录不存在')
  }

  const order = payment.order

  if (transaction.amount?.total !== undefined && transaction.amount.total !== moneyToCents(payment.amount)) {
    throw new Error('微信支付金额与本地订单金额不一致')
  }

  if (payment.status === 'paid') {
    return { payment, order }
  }

  return prisma.$transaction(async (tx) => {
    const updatedPayment = await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: 'paid',
        paidAt: transaction.success_time ? new Date(transaction.success_time) : new Date(),
        transactionId: transaction.transaction_id || payment.transactionId
      }
    })

    const updatedOrder = await tx.order.update({
      where: { id: payment.orderId! },
      data: order.status === 'PENDING_PAYMENT' ? { status: 'PENDING_CHECKIN' } : {}
    })

    if (order.status === 'PENDING_PAYMENT' && order.roomId) {
      await tx.room.update({
        where: { id: order.roomId },
        data: { status: 'RESERVED' }
      })
    }

    return {
      payment: updatedPayment,
      order: updatedOrder
    }
  })
}

export default router
