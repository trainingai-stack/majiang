import { Router, Response } from 'express'
import { body, validationResult } from 'express-validator'
import prisma from '../db'
import { authMiddleware, AuthRequest } from '../middleware/auth'

const router = Router()

router.get('/profile', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: {
        merchant: true,
        _count: {
          select: {
            games: true,
            receivedReviews: true
          }
        }
      }
    })
    
    if (!user) {
      return res.status(404).json({ error: '用户不存在' })
    }
    
    const avgRating = await prisma.review.aggregate({
      where: { receiverId: req.userId },
      _avg: { rating: true }
    })
    
    res.json({
      ...user,
      personalityTags: user.personalityTags ? JSON.parse(user.personalityTags) : [],
      avgRating: avgRating._avg.rating || 0,
      reviewCount: user._count.receivedReviews
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取用户信息失败' })
  }
})

router.put('/profile', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { nickname, avatar, gender, age, region, bio, gamePreference, skillLevel, personalityTags } = req.body
    
    const user = await prisma.user.update({
      where: { id: req.userId },
      data: {
        nickname,
        avatar,
        gender,
        age,
        region,
        bio,
        gamePreference,
        skillLevel,
        personalityTags: personalityTags ? JSON.stringify(personalityTags) : null
      }
    })
    
    res.json(user)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '更新用户信息失败' })
  }
})

router.post('/verify-realname', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { realName, idCard } = req.body
    
    if (!realName || !idCard) {
      return res.status(400).json({ error: '姓名和身份证号不能为空' })
    }
    
    if (!/^\d{17}[\dXx]$/.test(idCard)) {
      return res.status(400).json({ error: '身份证号格式不正确' })
    }
    
    const existingUser = await prisma.user.findFirst({
      where: {
        idCard,
        id: { not: req.userId }
      }
    })
    
    if (existingUser) {
      return res.status(400).json({ error: '该身份证已被其他账号绑定' })
    }
    
    const user = await prisma.user.update({
      where: { id: req.userId },
      data: {
        realName,
        idCard,
        isVerified: true
      }
    })
    
    res.json({ message: '实名认证成功', isVerified: true })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '实名认证失败' })
  }
})

router.get('/stats', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const games = await prisma.gameParticipant.findMany({
      where: { userId: req.userId },
      include: { game: true }
    })
    
    const totalGames = games.length
    const finishedGames = games.filter(g => g.game.status === 'FINISHED').length
    const winCount = games.filter(g => g.isWinner).length
    const winRate = finishedGames > 0 ? (winCount / finishedGames * 100).toFixed(1) : 0
    
    const reviews = await prisma.review.findMany({
      where: { receiverId: req.userId }
    })
    
    const avgRating = reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : 0
    
    const tagCounts: Record<string, number> = {}
    reviews.forEach(r => {
      if (r.tags) {
        const tags = r.tags.split(',')
        tags.forEach(tag => {
          tagCounts[tag] = (tagCounts[tag] || 0) + 1
        })
      }
    })
    
    res.json({
      totalGames,
      finishedGames,
      winCount,
      winRate,
      avgRating,
      reviewCount: reviews.length,
      topTags: Object.entries(tagCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([tag, count]) => ({ tag, count }))
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取统计数据失败' })
  }
})

router.get('/reviews', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { page = 1, limit = 10 } = req.query
    
    const reviews = await prisma.review.findMany({
      where: { receiverId: req.userId },
      include: {
        user: {
          select: { id: true, nickname: true, avatar: true }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit)
    })
    
    const total = await prisma.review.count({
      where: { receiverId: req.userId }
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

router.get('/games', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { page = 1, limit = 10, status } = req.query
    
    console.log('获取用户对局列表, status:', status, 'userId:', req.userId)
    
    const where: any = { userId: req.userId }
    if (status) {
      where.game = { status: String(status) }
    }
    
    const participations = await prisma.gameParticipant.findMany({
      where,
      include: {
        game: {
          include: {
            participants: {
              include: {
                user: {
                  select: { id: true, nickname: true, avatar: true }
                }
              }
            }
          }
        }
      },
      orderBy: { joinedAt: 'desc' },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit)
    })
    
    console.log('查询结果数量:', participations.length)
    
    const total = await prisma.gameParticipant.count({ where })
    
    res.json({
      games: participations.map(p => ({
        ...p.game,
        isCreator: p.isCreator,
        myScore: p.score,
        isWinner: p.isWinner
      })),
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取对局记录失败' })
  }
})

router.post('/blacklist', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { targetId, reason } = req.body
    
    if (!targetId) {
      return res.status(400).json({ error: '目标用户ID不能为空' })
    }
    
    if (targetId === req.userId) {
      return res.status(400).json({ error: '不能拉黑自己' })
    }
    
    const existing = await prisma.blacklist.findUnique({
      where: {
        ownerId_targetId: {
          ownerId: req.userId!,
          targetId
        }
      }
    })
    
    if (existing) {
      return res.status(400).json({ error: '该用户已在黑名单中' })
    }
    
    await prisma.blacklist.create({
      data: {
        ownerId: req.userId!,
        targetId,
        reason
      }
    })
    
    res.json({ message: '已加入黑名单' })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '加入黑名单失败' })
  }
})

router.delete('/blacklist/:targetId', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { targetId } = req.params
    
    await prisma.blacklist.delete({
      where: {
        ownerId_targetId: {
          ownerId: req.userId!,
          targetId
        }
      }
    })
    
    res.json({ message: '已移出黑名单' })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '移出黑名单失败' })
  }
})

router.get('/blacklist', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const blacklist = await prisma.blacklist.findMany({
      where: { ownerId: req.userId },
      include: {
        target: {
          select: { id: true, nickname: true, avatar: true }
        }
      }
    })
    
    res.json(blacklist)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取黑名单失败' })
  }
})

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        nickname: true,
        avatar: true,
        gender: true,
        region: true,
        gamePreference: true,
        skillLevel: true,
        creditScore: true,
        totalGames: true,
        winCount: true,
        isVerified: true,
        isAvatarVerified: true,
        createdAt: true
      }
    })
    
    if (!user) {
      return res.status(404).json({ error: '用户不存在' })
    }
    
    const avgRating = await prisma.review.aggregate({
      where: { receiverId: id },
      _avg: { rating: true }
    })
    
    const reviewCount = await prisma.review.count({
      where: { receiverId: id }
    })
    
    res.json({
      ...user,
      avgRating: avgRating._avg.rating || 0,
      reviewCount
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取用户信息失败' })
  }
})

export default router
