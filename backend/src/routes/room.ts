import { Router, Response } from 'express'
import { body, validationResult } from 'express-validator'
import prisma from '../db'
import { authMiddleware, merchantMiddleware, AuthRequest } from '../middleware/auth'

const router = Router()

router.get('/merchant/my', authMiddleware, merchantMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const merchant = await prisma.merchant.findUnique({
      where: { userId: req.userId }
    })
    
    if (!merchant) {
      return res.status(404).json({ error: '商家不存在' })
    }
    
    const rooms = await prisma.room.findMany({
      where: { merchantId: merchant.id },
      include: {
        timeSlots: {
          where: {
            startTime: { gte: new Date() }
          },
          orderBy: { startTime: 'asc' },
          take: 10
        },
        _count: {
          select: { orders: true }
        }
      }
    })
    
    res.json(rooms)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取房间列表失败' })
  }
})

router.get('/merchant/:merchantId', async (req: AuthRequest, res: Response) => {
  try {
    const { merchantId } = req.params
    const { date } = req.query
    
    const rooms = await prisma.room.findMany({
      where: {
        merchantId,
        status: { not: 'MAINTENANCE' }
      },
      include: {
        timeSlots: date ? {
          where: {
            startTime: {
              gte: new Date(`${date}T00:00:00`),
              lt: new Date(`${date}T23:59:59`)
            }
          }
        } : undefined
      }
    })
    
    res.json(rooms)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取房间列表失败' })
  }
})

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    const { date } = req.query
    
    const room = await prisma.room.findUnique({
      where: { id },
      include: {
        merchant: {
          select: {
            id: true,
            name: true,
            address: true,
            phone: true
          }
        },
        timeSlots: date ? {
          where: {
            startTime: {
              gte: new Date(`${date}T00:00:00`),
              lt: new Date(`${date}T23:59:59`)
            }
          },
          orderBy: { startTime: 'asc' }
        } : {
          where: {
            startTime: { gte: new Date() }
          },
          orderBy: { startTime: 'asc' },
          take: 20
        }
      }
    })
    
    if (!room) {
      return res.status(404).json({ error: '房间不存在' })
    }
    
    res.json(room)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取房间详情失败' })
  }
})

router.post('/',
  authMiddleware,
  merchantMiddleware,
  body('name').notEmpty().withMessage('房间名称不能为空'),
  body('hourlyPrice').isFloat({ min: 0 }).withMessage('价格必须大于等于0'),
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() })
      }
      
      const merchant = await prisma.merchant.findUnique({
        where: { userId: req.userId }
      })
      
      if (!merchant) {
        return res.status(404).json({ error: '商家不存在' })
      }
      
      const {
        name,
        capacity = 4,
        facilities,
        hourlyPrice,
        sessionPrice,
        description,
        images
      } = req.body
      
      const room = await prisma.room.create({
        data: {
          merchantId: merchant.id,
          name,
          capacity,
          facilities,
          hourlyPrice: Number(hourlyPrice),
          sessionPrice: sessionPrice ? Number(sessionPrice) : null,
          description,
          images,
          status: 'AVAILABLE'
        }
      })
      
      res.status(201).json(room)
    } catch (error) {
      console.error(error)
      res.status(500).json({ error: '创建房间失败' })
    }
  }
)

router.put('/:id', authMiddleware, merchantMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    
    const room = await prisma.room.findUnique({
      where: { id },
      include: { merchant: true }
    })
    
    if (!room) {
      return res.status(404).json({ error: '房间不存在' })
    }
    
    const merchant = await prisma.merchant.findUnique({
      where: { userId: req.userId }
    })
    
    if (!merchant || room.merchantId !== merchant.id) {
      return res.status(403).json({ error: '无权修改此房间' })
    }
    
    const {
      name,
      capacity,
      facilities,
      hourlyPrice,
      sessionPrice,
      description,
      images,
      status
    } = req.body
    
    const updated = await prisma.room.update({
      where: { id },
      data: {
        name,
        capacity,
        facilities,
        hourlyPrice: hourlyPrice !== undefined ? Number(hourlyPrice) : undefined,
        sessionPrice: sessionPrice !== undefined ? Number(sessionPrice) : undefined,
        description,
        images,
        status
      }
    })
    
    res.json(updated)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '更新房间失败' })
  }
})

router.delete('/:id', authMiddleware, merchantMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    
    const room = await prisma.room.findUnique({
      where: { id },
      include: { merchant: true }
    })
    
    if (!room) {
      return res.status(404).json({ error: '房间不存在' })
    }
    
    const merchant = await prisma.merchant.findUnique({
      where: { userId: req.userId }
    })
    
    if (!merchant || room.merchantId !== merchant.id) {
      return res.status(403).json({ error: '无权删除此房间' })
    }
    
    await prisma.room.delete({
      where: { id }
    })
    
    res.json({ message: '删除成功' })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '删除房间失败' })
  }
})

router.post('/:id/timeslots', authMiddleware, merchantMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    const { timeSlots } = req.body
    
    if (!Array.isArray(timeSlots)) {
      return res.status(400).json({ error: '时间段格式错误' })
    }
    
    const room = await prisma.room.findUnique({
      where: { id },
      include: { merchant: true }
    })
    
    if (!room) {
      return res.status(404).json({ error: '房间不存在' })
    }
    
    const merchant = await prisma.merchant.findUnique({
      where: { userId: req.userId }
    })
    
    if (!merchant || room.merchantId !== merchant.id) {
      return res.status(403).json({ error: '无权操作此房间' })
    }
    
    const createdSlots = []
    for (const slot of timeSlots) {
      const existing = await prisma.timeSlot.findFirst({
        where: {
          roomId: id,
          startTime: new Date(slot.startTime),
          endTime: new Date(slot.endTime)
        }
      })
      
      if (!existing) {
        const created = await prisma.timeSlot.create({
          data: {
            roomId: id,
            startTime: new Date(slot.startTime),
            endTime: new Date(slot.endTime),
            price: slot.price || room.hourlyPrice,
            isAvailable: true
          }
        })
        createdSlots.push(created)
      }
    }
    
    res.status(201).json(createdSlots)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '创建时间段失败' })
  }
})

router.put('/:id/status', authMiddleware, merchantMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    const { status } = req.body
    
    if (!['AVAILABLE', 'RESERVED', 'IN_USE', 'MAINTENANCE'].includes(status)) {
      return res.status(400).json({ error: '无效的状态' })
    }
    
    const room = await prisma.room.findUnique({
      where: { id },
      include: { merchant: true }
    })
    
    if (!room) {
      return res.status(404).json({ error: '房间不存在' })
    }
    
    const merchant = await prisma.merchant.findUnique({
      where: { userId: req.userId }
    })
    
    if (!merchant || room.merchantId !== merchant.id) {
      return res.status(403).json({ error: '无权操作此房间' })
    }
    
    const updated = await prisma.room.update({
      where: { id },
      data: { status }
    })
    
    res.json(updated)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '更新状态失败' })
  }
})

export default router
