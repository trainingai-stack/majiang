import { Router, Response } from 'express'
import { v4 as uuidv4 } from 'uuid'
import prisma from '../db'
import { authMiddleware, AuthRequest } from '../middleware/auth'

const router = Router()

const generatePaymentNo = () => {
  const date = new Date()
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '')
  const random = Math.random().toString(36).slice(-8).toUpperCase()
  return `PAY${dateStr}${random}`
}

router.post('/create', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { orderId, gameId, amount, type, method } = req.body
    
    if (!amount || amount <= 0) {
      return res.status(400).json({ error: '金额无效' })
    }
    
    let order = null
    let game = null
    
    if (orderId) {
      order = await prisma.order.findUnique({
        where: { id: orderId }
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
    }
    
    if (gameId) {
      game = await prisma.game.findUnique({
        where: { id: gameId }
      })
      
      if (!game) {
        return res.status(404).json({ error: '对局不存在' })
      }
    }
    
    const payment = await prisma.payment.create({
      data: {
        paymentNo: generatePaymentNo(),
        userId: req.userId!,
        orderId: orderId || null,
        gameId: gameId || null,
        amount: Number(amount),
        type: type || 'order',
        method: method || 'wechat',
        status: 'pending'
      }
    })
    
    res.status(201).json({
      paymentId: payment.id,
      paymentNo: payment.paymentNo,
      amount: payment.amount
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '创建支付失败' })
  }
})

router.post('/mock-pay', authMiddleware, async (req: AuthRequest, res: Response) => {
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

export default router
