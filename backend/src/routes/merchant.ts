import { Router, Response } from 'express'
import { body, validationResult } from 'express-validator'
import prisma from '../db'
import { authMiddleware, merchantMiddleware, AuthRequest } from '../middleware/auth'

const router = Router()

export const merchantApplyValidators = [
  body('name').notEmpty().withMessage('门店名称不能为空'),
  body('address').notEmpty().withMessage('门店地址不能为空'),
  body('phone').notEmpty().withMessage('联系电话不能为空'),
  body('licenseUrl').notEmpty().withMessage('请上传营业执照')
]

router.get('/nearby', async (req: AuthRequest, res: Response) => {
  try {
    const { lat, lng, distance = 10, page = 1, limit = 10 } = req.query
    
    const merchants = await prisma.merchant.findMany({
      where: { status: 'APPROVED' },
      include: {
        user: {
          select: { id: true, nickname: true, avatar: true }
        },
        rooms: {
          where: { status: 'AVAILABLE' },
          take: 3
        },
        _count: {
          select: { reviews: true }
        }
      },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit)
    })
    
    let filteredMerchants = merchants
    if (lat && lng) {
      const userLat = Number(lat)
      const userLng = Number(lng)
      const maxDistance = Number(distance)
      
      filteredMerchants = merchants.filter(m => {
        if (!m.latitude || !m.longitude) return true
        const dist = Math.sqrt(
          Math.pow(m.latitude - userLat, 2) + 
          Math.pow(m.longitude - userLng, 2)
        ) * 111
        return dist <= maxDistance
      })
    }
    
    const total = await prisma.merchant.count({
      where: { status: 'APPROVED' }
    })
    
    res.json({
      merchants: filteredMerchants,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取附近商家失败' })
  }
})

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const merchants = await prisma.merchant.findMany({
      where: { status: 'APPROVED' },
      select: {
        id: true,
        name: true,
        address: true,
        latitude: true,
        longitude: true,
        rating: true,
        logo: true
      },
      orderBy: { rating: 'desc' }
    })
    
    res.json({ merchants })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取商家列表失败' })
  }
})

router.get('/my', authMiddleware, merchantMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const merchant = await prisma.merchant.findUnique({
      where: { userId: req.userId },
      include: {
        user: {
          select: { id: true, nickname: true, avatar: true, phone: true }
        },
        rooms: true,
        _count: {
          select: { orders: true, reviews: true }
        }
      }
    })
    
    if (!merchant) {
      return res.status(404).json({ error: '商家信息不存在' })
    }
    
    res.json(merchant)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取商家信息失败' })
  }
})

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    
    const merchant = await prisma.merchant.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, nickname: true, avatar: true }
        },
        rooms: {
          where: { status: { not: 'MAINTENANCE' } },
          include: {
            orders: {
              where: { status: 'PENDING_PAYMENT' },
              select: { id: true },
              take: 1
            }
          }
        },
        reviews: {
          include: {
            user: {
              select: { id: true, nickname: true, avatar: true }
            }
          },
          orderBy: { createdAt: 'desc' },
          take: 10
        },
        _count: {
          select: { reviews: true, orders: true }
        }
      }
    })
    
    if (!merchant) {
      return res.status(404).json({ error: '商家不存在' })
    }
    
    res.json({
      ...merchant,
      rooms: merchant.rooms.map(room => ({
        ...room,
        bookingStatus: room.orders.length > 0 ? 'LOCKED' : null,
        orders: undefined
      }))
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取商家详情失败' })
  }
})

router.get('/:id/reviews', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    const { page = 1, limit = 20 } = req.query
    
    const merchant = await prisma.merchant.findUnique({
      where: { id },
      select: { name: true }
    })
    
    if (!merchant) {
      return res.status(404).json({ error: '商家不存在' })
    }
    
    const reviews = await prisma.merchantReview.findMany({
      where: { merchantId: id },
      include: {
        user: {
          select: { id: true, nickname: true, avatar: true }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit)
    })
    
    const total = await prisma.merchantReview.count({
      where: { merchantId: id }
    })
    
    res.json({
      merchant: { name: merchant.name },
      reviews,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取评价失败' })
  }
})

router.post('/apply',
  authMiddleware,
  ...merchantApplyValidators,
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() })
      }
      
      const existingMerchant = await prisma.merchant.findUnique({
        where: { userId: req.userId }
      })
      
      if (existingMerchant) {
        return res.status(400).json({ error: '您已申请过商家入驻' })
      }
      
      const {
        name,
        logo,
        description,
        address,
        latitude,
        longitude,
        phone,
        businessHours,
        images,
        licenseUrl,
        legalPersonName,
        legalPersonId
      } = req.body
      
      const merchant = await prisma.merchant.create({
        data: {
          userId: req.userId!,
          name,
          logo,
          description,
          address,
          latitude: latitude ? Number(latitude) : null,
          longitude: longitude ? Number(longitude) : null,
          phone,
          businessHours,
          images,
          licenseUrl,
          legalPersonName,
          legalPersonId,
          status: 'PENDING'
        }
      })
      
      await prisma.user.update({
        where: { id: req.userId },
        data: { role: 'MERCHANT' }
      })
      
      res.status(201).json(merchant)
    } catch (error) {
      console.error(error)
      res.status(500).json({ error: '申请入驻失败' })
    }
  }
)

router.put('/my', authMiddleware, merchantMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const {
      name,
      logo,
      description,
      address,
      latitude,
      longitude,
      phone,
      businessHours,
      images
    } = req.body
    const normalizedImages = typeof images === 'string' ? images : undefined
    const coverLogo = typeof logo === 'string' && logo.trim()
      ? logo.trim()
      : normalizedImages !== undefined
        ? normalizedImages.split(',').map((item: string) => item.trim()).filter(Boolean)[0] || null
        : undefined
    
    const merchant = await prisma.merchant.update({
      where: { userId: req.userId },
      data: {
        name,
        logo: coverLogo,
        description,
        address,
        latitude: latitude ? Number(latitude) : undefined,
        longitude: longitude ? Number(longitude) : undefined,
        phone,
        businessHours,
        images: normalizedImages
      }
    })
    
    res.json(merchant)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '更新商家信息失败' })
  }
})

router.get('/my/stats', authMiddleware, merchantMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { startDate, endDate } = req.query
    
    const merchant = await prisma.merchant.findUnique({
      where: { userId: req.userId }
    })
    
    if (!merchant) {
      return res.status(404).json({ error: '商家不存在' })
    }
    
    const dateFilter: any = {}
    if (startDate || endDate) {
      dateFilter.createdAt = {}
      if (startDate) dateFilter.createdAt.gte = new Date(startDate as string)
      if (endDate) dateFilter.createdAt.lte = new Date(endDate as string)
    }
    
    const orders = await prisma.order.findMany({
      where: {
        merchantId: merchant.id,
        ...dateFilter
      },
      include: { payment: true }
    })
    
    const totalRevenue = orders
      .filter(o => o.payment && o.payment.status === 'paid')
      .reduce((sum, o) => sum + o.finalPrice, 0)
    
    const completedOrders = orders.filter(o => o.status === 'COMPLETED').length
    const cancelledOrders = orders.filter(o => o.status === 'CANCELLED').length
    
    const rooms = await prisma.room.findMany({
      where: { merchantId: merchant.id },
      include: {
        orders: {
          where: dateFilter
        }
      }
    })
    
    const roomUtilization = rooms.map(room => {
      const totalSlots = 24
      const usedSlots = room.orders.length
      return {
        roomId: room.id,
        roomName: room.name,
        utilization: (usedSlots / totalSlots * 100).toFixed(1)
      }
    })
    
    res.json({
      totalRevenue,
      totalOrders: orders.length,
      completedOrders,
      cancelledOrders,
      roomUtilization
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取统计数据失败' })
  }
})

router.get('/my/reviews', authMiddleware, merchantMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { page = 1, limit = 10 } = req.query
    
    const merchant = await prisma.merchant.findUnique({
      where: { userId: req.userId }
    })
    
    if (!merchant) {
      return res.status(404).json({ error: '商家不存在' })
    }
    
    const reviews = await prisma.merchantReview.findMany({
      where: { merchantId: merchant.id },
      include: {
        user: {
          select: { id: true, nickname: true, avatar: true }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit)
    })
    
    const total = await prisma.merchantReview.count({
      where: { merchantId: merchant.id }
    })
    
    res.json({
      reviews,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取评价失败' })
  }
})

router.post('/my/reviews/:reviewId/reply', authMiddleware, merchantMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { reviewId } = req.params
    const { reply } = req.body
    
    if (!reply) {
      return res.status(400).json({ error: '回复内容不能为空' })
    }
    
    const review = await prisma.merchantReview.findUnique({
      where: { id: reviewId }
    })
    
    if (!review) {
      return res.status(404).json({ error: '评价不存在' })
    }
    
    const merchant = await prisma.merchant.findUnique({
      where: { userId: req.userId }
    })
    
    if (!merchant || review.merchantId !== merchant.id) {
      return res.status(403).json({ error: '无权回复此评价' })
    }
    
    const updated = await prisma.merchantReview.update({
      where: { id: reviewId },
      data: {
        reply,
        repliedAt: new Date()
      }
    })
    
    res.json(updated)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '回复失败' })
  }
})

export default router
