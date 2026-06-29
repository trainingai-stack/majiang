import { Router, Response } from 'express'
import { body, validationResult } from 'express-validator'
import { v4 as uuidv4 } from 'uuid'
import prisma from '../db'
import { authMiddleware, merchantMiddleware, AuthRequest } from '../middleware/auth'

const router = Router()

const generateOrderNo = () => {
  const date = new Date()
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '')
  const random = Math.random().toString(36).slice(-6).toUpperCase()
  return `${dateStr}${random}`
}

const generateCheckinCode = () => {
  return Math.random().toString().slice(-6)
}

router.get('/my', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { status, page = 1, limit = 10 } = req.query
    
    const where: any = { userId: req.userId }
    if (status) {
      where.status = status
    }
    
    const orders = await prisma.order.findMany({
      where,
      include: {
        merchant: {
          select: { id: true, name: true, address: true, phone: true }
        },
        room: {
          select: { id: true, name: true, capacity: true }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit)
    })
    
    const total = await prisma.order.count({ where })
    
    res.json({
      orders,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取订单列表失败' })
  }
})

router.get('/merchant/my', authMiddleware, merchantMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { status, page = 1, limit = 10 } = req.query
    
    const merchant = await prisma.merchant.findUnique({
      where: { userId: req.userId }
    })
    
    if (!merchant) {
      return res.status(404).json({ error: '商家不存在' })
    }
    
    const where: any = { merchantId: merchant.id }
    if (status) {
      where.status = status
    }
    
    const orders = await prisma.order.findMany({
      where,
      include: {
        user: {
          select: { id: true, nickname: true, avatar: true, phone: true }
        },
        room: {
          select: { id: true, name: true, capacity: true }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit)
    })
    
    const total = await prisma.order.count({ where })
    
    res.json({
      orders,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取订单列表失败' })
  }
})

router.get('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, nickname: true, avatar: true, phone: true }
        },
        merchant: {
          select: { id: true, name: true, address: true, phone: true, logo: true }
        },
        room: {
          select: { id: true, name: true, capacity: true, facilities: true }
        },
        timeSlot: true,
        payment: true
      }
    })
    
    if (!order) {
      return res.status(404).json({ error: '订单不存在' })
    }
    
    const merchant = await prisma.merchant.findUnique({
      where: { userId: req.userId }
    })
    
    if (order.userId !== req.userId && (!merchant || order.merchantId !== merchant.id)) {
      return res.status(403).json({ error: '无权查看此订单' })
    }
    
    res.json(order)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取订单详情失败' })
  }
})

router.post('/',
  authMiddleware,
  body('merchantId').notEmpty(),
  body('roomId').notEmpty(),
  body('scheduledDate').isISO8601(),
  body('startTime').notEmpty(),
  body('endTime').notEmpty(),
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() })
      }
      
      const {
        merchantId,
        roomId,
        timeSlotId,
        scheduledDate,
        startTime,
        endTime,
        duration,
        remark
      } = req.body
      
      const room = await prisma.room.findUnique({
        where: { id: roomId }
      })
      
      if (!room || room.merchantId !== merchantId) {
        return res.status(400).json({ error: '房间不存在或不属于该商家' })
      }
      
      if (room.status === 'MAINTENANCE') {
        return res.status(400).json({ error: '该房间正在维护中' })
      }
      
      const existingOrder = await prisma.order.findFirst({
        where: {
          roomId,
          scheduledDate: new Date(scheduledDate),
          startTime: { lt: endTime },
          endTime: { gt: startTime },
          status: { in: ['PENDING_PAYMENT', 'PENDING_CHECKIN', 'ONGOING'] }
        }
      })
      
      if (existingOrder) {
        return res.status(400).json({ error: '该时间段已被预约' })
      }
      
      const hourlyPrice = room.hourlyPrice
      const totalHours = duration || calculateHours(startTime, endTime)
      const originalPrice = hourlyPrice * totalHours
      
      const order = await prisma.order.create({
        data: {
          orderNo: generateOrderNo(),
          userId: req.userId!,
          merchantId,
          roomId,
          timeSlotId,
          scheduledDate: new Date(scheduledDate),
          startTime,
          endTime,
          duration: totalHours,
          originalPrice,
          finalPrice: originalPrice,
          checkinCode: generateCheckinCode(),
          remark,
          status: 'PENDING_PAYMENT'
        },
        include: {
          merchant: true,
          room: true
        }
      })
      
      res.status(201).json(order)
    } catch (error) {
      console.error(error)
      res.status(500).json({ error: '创建订单失败' })
    }
  }
)

function calculateHours(startTime: string, endTime: string): number {
  const [startHour, startMin] = startTime.split(':').map(Number)
  const [endHour, endMin] = endTime.split(':').map(Number)
  const startMinutes = startHour * 60 + startMin
  const endMinutes = endHour * 60 + endMin
  return Math.ceil((endMinutes - startMinutes) / 60)
}

async function refreshRoomOccupancyStatus(tx: any, roomId: string) {
  const room = await tx.room.findUnique({
    where: { id: roomId },
    select: { status: true }
  })
  if (room?.status === 'MAINTENANCE') return

  const ongoingOrder = await tx.order.findFirst({
    where: { roomId, status: 'ONGOING' },
    select: { id: true }
  })
  const reservedOrder = ongoingOrder ? null : await tx.order.findFirst({
    where: { roomId, status: 'PENDING_CHECKIN' },
    select: { id: true }
  })

  await tx.room.update({
    where: { id: roomId },
    data: { status: ongoingOrder ? 'IN_USE' : reservedOrder ? 'RESERVED' : 'AVAILABLE' }
  })
}

router.post('/:id/cancel', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    const { reason } = req.body
    
    const order = await prisma.order.findUnique({
      where: { id },
      include: { payment: true }
    })
    
    if (!order) {
      return res.status(404).json({ error: '订单不存在' })
    }
    
    if (order.userId !== req.userId) {
      return res.status(403).json({ error: '无权取消此订单' })
    }
    
    if (!['PENDING_PAYMENT', 'PENDING_CHECKIN'].includes(order.status)) {
      return res.status(400).json({ error: '该订单无法取消' })
    }
    
    if (order.payment && order.payment.status === 'paid') {
      await prisma.payment.update({
        where: { id: order.payment.id },
        data: { status: 'refunded' }
      })
    }
    
    const updated = await prisma.$transaction(async (tx) => {
      const cancelled = await tx.order.update({
        where: { id },
        data: { status: 'CANCELLED' }
      })
      if (order.roomId) {
        await refreshRoomOccupancyStatus(tx, order.roomId)
      }
      return cancelled
    })
    
    res.json(updated)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '取消订单失败' })
  }
})

router.post('/:id/checkin', authMiddleware, merchantMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    const { checkinCode } = req.body
    
    const order = await prisma.order.findUnique({
      where: { id },
      include: { merchant: true }
    })
    
    if (!order) {
      return res.status(404).json({ error: '订单不存在' })
    }
    
    const merchant = await prisma.merchant.findUnique({
      where: { userId: req.userId }
    })
    
    if (!merchant || order.merchantId !== merchant.id) {
      return res.status(403).json({ error: '无权核销此订单' })
    }
    
    if (order.status !== 'PENDING_CHECKIN') {
      return res.status(400).json({ error: '该订单状态不允许核销' })
    }
    
    if (checkinCode && order.checkinCode !== checkinCode) {
      return res.status(400).json({ error: '核销码错误' })
    }
    
    const updated = await prisma.$transaction(async (tx) => {
      const checkedIn = await tx.order.update({
        where: { id },
        data: {
          status: 'ONGOING',
          checkedInAt: new Date()
        }
      })
      if (order.roomId) {
        await tx.room.update({
          where: { id: order.roomId },
          data: { status: 'IN_USE' }
        })
      }
      return checkedIn
    })
    
    res.json(updated)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '核销失败' })
  }
})

router.post('/:id/complete', authMiddleware, merchantMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    
    const order = await prisma.order.findUnique({
      where: { id },
      include: { merchant: true }
    })
    
    if (!order) {
      return res.status(404).json({ error: '订单不存在' })
    }
    
    const merchant = await prisma.merchant.findUnique({
      where: { userId: req.userId }
    })
    
    if (!merchant || order.merchantId !== merchant.id) {
      return res.status(403).json({ error: '无权操作此订单' })
    }
    
    if (order.status !== 'ONGOING') {
      return res.status(400).json({ error: '该订单状态不允许完成' })
    }
    
    const updated = await prisma.$transaction(async (tx) => {
      const completed = await tx.order.update({
        where: { id },
        data: { status: 'COMPLETED' }
      })
      if (order.roomId) {
        await refreshRoomOccupancyStatus(tx, order.roomId)
      }
      return completed
    })
    
    res.json(updated)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '完成订单失败' })
  }
})

router.post('/:id/review', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    const { rating, environmentRating, serviceRating, facilityRating, comment, images } = req.body
    
    const order = await prisma.order.findUnique({
      where: { id }
    })
    
    if (!order) {
      return res.status(404).json({ error: '订单不存在' })
    }
    
    if (order.userId !== req.userId) {
      return res.status(403).json({ error: '无权评价此订单' })
    }
    
    if (order.status !== 'COMPLETED') {
      return res.status(400).json({ error: '只能评价已完成的订单' })
    }
    
    const existingReview = await prisma.merchantReview.findFirst({
      where: { orderId: id }
    })
    
    if (existingReview) {
      return res.status(400).json({ error: '该订单已评价' })
    }
    
    const review = await prisma.merchantReview.create({
      data: {
        merchantId: order.merchantId,
        userId: req.userId!,
        orderId: id,
        rating,
        environmentRating,
        serviceRating,
        facilityRating,
        comment,
        images: images?.join(',')
      }
    })
    
    const avgRating = await prisma.merchantReview.aggregate({
      where: { merchantId: order.merchantId },
      _avg: { rating: true }
    })
    
    const reviewCount = await prisma.merchantReview.count({
      where: { merchantId: order.merchantId }
    })
    
    await prisma.merchant.update({
      where: { id: order.merchantId },
      data: {
        rating: avgRating._avg.rating || 0,
        reviewCount
      }
    })
    
    res.status(201).json(review)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '评价失败' })
  }
})

export default router
