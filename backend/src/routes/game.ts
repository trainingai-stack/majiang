import { Router, Response } from 'express'
import { body, validationResult } from 'express-validator'
import prisma from '../db'
import { authMiddleware, AuthRequest } from '../middleware/auth'

const router = Router()

router.get('/nearby', async (req: AuthRequest, res: Response) => {
  try {
    const { lat, lng, distance = 10, page = 1, limit = 10, gameType } = req.query
    
    const where: any = {
      status: 'PENDING'
    }
    
    if (gameType) {
      where.gameType = gameType
    }
    
    const games = await prisma.game.findMany({
      where,
      include: {
        participants: {
          include: {
            user: {
              select: { id: true, nickname: true, avatar: true }
            }
          }
        }
      },
      orderBy: { scheduledTime: 'asc' },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit)
    })
    
    let filteredGames = games
    if (lat && lng) {
      const userLat = Number(lat)
      const userLng = Number(lng)
      const maxDistance = Number(distance)
      
      filteredGames = games.filter(game => {
        if (!game.latitude || !game.longitude) return true
        const dist = Math.sqrt(
          Math.pow(game.latitude - userLat, 2) + 
          Math.pow(game.longitude - userLng, 2)
        ) * 111
        return dist <= maxDistance
      })
    }
    
    const total = await prisma.game.count({ where })
    
    res.json({
      games: filteredGames,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取附近对局失败' })
  }
})

router.get('/my', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { status, page = 1, limit = 10 } = req.query
    
    const where: any = { userId: req.userId }
    if (status) {
      where.game = { status }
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
    
    const total = await prisma.gameParticipant.count({ where })
    
    res.json({
      games: participations.map(p => ({
        ...p.game,
        isCreator: p.isCreator,
        myScore: p.score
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
    res.status(500).json({ error: '获取我的对局失败' })
  }
})

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    
    const game = await prisma.game.findUnique({
      where: { id },
      include: {
        participants: {
          include: {
            user: {
              select: { 
                id: true, 
                nickname: true, 
                avatar: true, 
                creditScore: true,
                gender: true,
                personalityTags: true
              }
            }
          }
        },
        chatMessages: {
          include: {
            user: {
              select: { id: true, nickname: true, avatar: true }
            }
          },
          orderBy: { createdAt: 'asc' },
          take: 50
        }
      }
    })
    
    if (!game) {
      return res.status(404).json({ error: '对局不存在' })
    }
    
    const matchedRecord = await prisma.matchingPool.findFirst({
      where: { gameId: id }
    })
    
    const participantsWithTags = game.participants.map(p => ({
      ...p,
      user: {
        ...p.user,
        personalityTags: p.user.personalityTags ? JSON.parse(p.user.personalityTags) : []
      }
    }))
    
    res.json({ 
      ...game, 
      participants: participantsWithTags,
      isMatchedGame: !!matchedRecord 
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取对局详情失败' })
  }
})

router.post('/',
  authMiddleware,
  body('title').notEmpty().withMessage('标题不能为空'),
  body('gameType').isIn(['SICHUAN', 'GUOBIAO', 'GUANGDONG', 'OTHER']),
  body('scheduledTime').isISO8601(),
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() })
      }
      
      const {
        title,
        gameType,
        maxPlayers = 4,
        location,
        latitude,
        longitude,
        roomId,
        merchantId,
        scheduledTime,
        duration,
        deposit,
        fee,
        isPrivate,
        password,
        description
      } = req.body
      
      const game = await prisma.game.create({
        data: {
          creatorId: req.userId!,
          title,
          gameType,
          maxPlayers,
          location,
          latitude: latitude ? Number(latitude) : null,
          longitude: longitude ? Number(longitude) : null,
          roomId,
          merchantId,
          scheduledTime: new Date(scheduledTime),
          duration,
          deposit: deposit ? Number(deposit) : null,
          fee: fee ? Number(fee) : null,
          isPrivate: isPrivate || false,
          password: isPrivate ? password : null,
          description,
          currentPlayers: 1,
          participants: {
            create: {
              userId: req.userId!,
              isCreator: true,
              isReady: true
            }
          }
        },
        include: {
          participants: {
            include: {
              user: {
                select: { id: true, nickname: true, avatar: true }
              }
            }
          }
        }
      })
      
      res.status(201).json(game)
    } catch (error) {
      console.error(error)
      res.status(500).json({ error: '创建对局失败' })
    }
  }
)

router.post('/:id/join', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    const { password } = req.body
    
    const game = await prisma.game.findUnique({
      where: { id },
      include: { participants: true }
    })
    
    if (!game) {
      return res.status(404).json({ error: '对局不存在' })
    }
    
    if (game.status !== 'PENDING') {
      return res.status(400).json({ error: '该对局已开始或已结束' })
    }
    
    if (game.participants.length >= game.maxPlayers) {
      return res.status(400).json({ error: '该对局已满员' })
    }
    
    const existingParticipant = game.participants.find(p => p.userId === req.userId)
    if (existingParticipant) {
      return res.status(400).json({ error: '您已加入该对局' })
    }
    
    if (game.isPrivate && game.password !== password) {
      return res.status(400).json({ error: '口令错误' })
    }
    
    const participant = await prisma.gameParticipant.create({
      data: {
        gameId: id,
        userId: req.userId!,
        isCreator: false,
        isReady: false
      },
      include: {
        user: {
          select: { id: true, nickname: true, avatar: true }
        }
      }
    })
    
    await prisma.game.update({
      where: { id },
      data: { currentPlayers: { increment: 1 } }
    })
    
    res.status(201).json(participant)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '加入对局失败' })
  }
})

router.post('/:id/leave', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    
    const participant = await prisma.gameParticipant.findFirst({
      where: { gameId: id, userId: req.userId }
    })
    
    if (!participant) {
      return res.status(400).json({ error: '您未加入该对局' })
    }
    
    const game = await prisma.game.findUnique({
      where: { id },
      include: { participants: true }
    })
    
    if (!game) {
      return res.status(404).json({ error: '对局不存在' })
    }
    
    const matchedRecord = await prisma.matchingPool.findFirst({
      where: { gameId: id }
    })
    
    const isMatchedGame = !!matchedRecord
    
    await prisma.gameParticipant.delete({
      where: { id: participant.id }
    })
    
    const remainingPlayers = game.participants.length - 1
    const remainingParticipant = game.participants.find(p => p.id !== participant.id)
    
    if (remainingPlayers === 0) {
      await prisma.game.delete({
        where: { id }
      })
      
      if (matchedRecord) {
        await prisma.matchingPool.deleteMany({
          where: { gameId: id }
        })
      }
    } else {
      await prisma.game.update({
        where: { id },
        data: { currentPlayers: { decrement: 1 } }
      })
      
      if (isMatchedGame && remainingParticipant) {
        await prisma.matchingPool.deleteMany({
          where: { gameId: id }
        })
        
        await prisma.matchingPool.create({
          data: {
            userId: remainingParticipant.userId,
            matchType: matchedRecord.matchType,
            gameType: matchedRecord.gameType,
            provinceCode: matchedRecord.provinceCode,
            cityCode: matchedRecord.cityCode,
            districtCode: matchedRecord.districtCode,
            gender: matchedRecord.gender,
            skillLevel: matchedRecord.skillLevel,
            personalityTags: matchedRecord.personalityTags,
            status: 'PENDING',
            expiresAt: new Date(Date.now() + 30 * 60 * 1000)
          }
        })
      }
    }
    
    res.json({ message: '已退出对局', gameDeleted: remainingPlayers === 0 })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '退出对局失败' })
  }
})

router.post('/:id/ready', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    
    const participant = await prisma.gameParticipant.findFirst({
      where: { gameId: id, userId: req.userId }
    })
    
    if (!participant) {
      return res.status(400).json({ error: '您未加入该对局' })
    }
    
    const updated = await prisma.gameParticipant.update({
      where: { id: participant.id },
      data: { isReady: !participant.isReady }
    })
    
    res.json(updated)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '操作失败' })
  }
})

router.put('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    
    const participant = await prisma.gameParticipant.findFirst({
      where: { gameId: id, userId: req.userId, isCreator: true }
    })
    
    if (!participant) {
      return res.status(403).json({ error: '只有创建者可以修改对局' })
    }
    
    const {
      title,
      gameType,
      maxPlayers,
      location,
      latitude,
      longitude,
      scheduledTime,
      duration,
      deposit,
      fee,
      isPrivate,
      password,
      description
    } = req.body
    
    const game = await prisma.game.update({
      where: { id },
      data: {
        title,
        gameType,
        maxPlayers,
        location,
        latitude: latitude ? Number(latitude) : undefined,
        longitude: longitude ? Number(longitude) : undefined,
        scheduledTime: scheduledTime ? new Date(scheduledTime) : undefined,
        duration,
        deposit: deposit !== undefined ? Number(deposit) : undefined,
        fee: fee !== undefined ? Number(fee) : undefined,
        isPrivate,
        password: isPrivate ? password : undefined,
        description
      }
    })
    
    res.json(game)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '更新对局失败' })
  }
})

router.delete('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    
    const participant = await prisma.gameParticipant.findFirst({
      where: { gameId: id, userId: req.userId, isCreator: true }
    })
    
    if (!participant) {
      return res.status(403).json({ error: '只有创建者可以取消对局' })
    }
    
    const matchedRecord = await prisma.matchingPool.findFirst({
      where: { gameId: id }
    })
    
    if (matchedRecord) {
      return res.status(400).json({ error: '匹配的局不能取消，只能退出' })
    }
    
    await prisma.game.update({
      where: { id },
      data: { status: 'CANCELLED' }
    })
    
    res.json({ message: '对局已取消' })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '取消对局失败' })
  }
})

router.post('/:id/start', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    
    const participant = await prisma.gameParticipant.findFirst({
      where: { gameId: id, userId: req.userId, isCreator: true }
    })
    
    if (!participant) {
      return res.status(403).json({ error: '只有创建者可以开始对局' })
    }
    
    const game = await prisma.game.findUnique({
      where: { id },
      include: { participants: true }
    })
    
    if (!game) {
      return res.status(404).json({ error: '对局不存在' })
    }
    
    const allReady = game.participants.every(p => p.isReady)
    if (!allReady) {
      return res.status(400).json({ error: '还有玩家未准备' })
    }
    
    const updated = await prisma.game.update({
      where: { id },
      data: { status: 'ONGOING' }
    })
    
    res.json(updated)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '开始对局失败' })
  }
})

router.post('/:id/finish', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    const { scores } = req.body
    
    const participant = await prisma.gameParticipant.findFirst({
      where: { gameId: id, userId: req.userId, isCreator: true }
    })
    
    if (!participant) {
      return res.status(403).json({ error: '只有创建者可以结束对局' })
    }
    
    if (scores && Array.isArray(scores)) {
      const maxScore = Math.max(...scores.map((s: any) => s.score))
      
      for (const s of scores) {
        await prisma.gameParticipant.update({
          where: { id: s.participantId },
          data: {
            score: s.score,
            isWinner: s.score === maxScore
          }
        })
        
        await prisma.user.update({
          where: { id: s.userId },
          data: {
            totalGames: { increment: 1 },
            totalScore: { increment: s.score },
            winCount: s.score === maxScore ? { increment: 1 } : undefined
          }
        })
      }
    }
    
    const updated = await prisma.game.update({
      where: { id },
      data: { status: 'FINISHED' }
    })
    
    res.json(updated)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '结束对局失败' })
  }
})

router.post('/:id/review', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    const { merchantReview, playerReviews } = req.body
    
    const participant = await prisma.gameParticipant.findFirst({
      where: { gameId: id, userId: req.userId }
    })
    
    if (!participant) {
      return res.status(400).json({ error: '您未参与该对局' })
    }
    
    const game = await prisma.game.findUnique({
      where: { id },
      include: { participants: true }
    })
    
    if (!game || game.status !== 'FINISHED') {
      return res.status(400).json({ error: '对局未结束，无法评价' })
    }
    
    if (game.merchantId && merchantReview && 
        merchantReview.environment && merchantReview.service && merchantReview.catering) {
      const avgRating = Math.round((merchantReview.environment + merchantReview.service + merchantReview.catering) / 3)
      
      await prisma.merchantReview.create({
        data: {
          merchantId: game.merchantId,
          userId: req.userId!,
          rating: avgRating,
          environmentRating: merchantReview.environment,
          serviceRating: merchantReview.service,
          facilityRating: merchantReview.catering,
          comment: merchantReview.comment || ''
        }
      })
      
      const avgMerchantRating = await prisma.merchantReview.aggregate({
        where: { merchantId: game.merchantId },
        _avg: { rating: true }
      })
      
      await prisma.merchant.update({
        where: { id: game.merchantId },
        data: { rating: avgMerchantRating._avg.rating || 5 }
      })
    }
    
    if (playerReviews && Array.isArray(playerReviews) && playerReviews.length > 0) {
      for (const review of playerReviews) {
        if (!review.userId || !review.honesty || !review.personality || !review.skill) {
          continue
        }
        
        const targetParticipant = game.participants.find(p => p.userId === review.userId)
        if (!targetParticipant) continue
        
        const avgRating = Math.round((review.honesty + review.personality + review.skill) / 3)
        
        await prisma.review.create({
          data: {
            gameId: id,
            reviewerId: req.userId!,
            receiverId: review.userId,
            rating: avgRating,
            tags: `诚信:${review.honesty},性格:${review.personality},技术:${review.skill}`,
            comment: review.comment || ''
          }
        })
        
        const avgUserRating = await prisma.review.aggregate({
          where: { receiverId: review.userId },
          _avg: { rating: true }
        })
        
        const avgRatingValue = avgUserRating._avg.rating || 3
        const newCreditScore = Math.round(100 + (avgRatingValue - 3) * 10)
        await prisma.user.update({
          where: { id: review.userId },
          data: { creditScore: Math.min(150, Math.max(0, newCreditScore)) }
        })
      }
    }
    
    res.json({ message: '评价成功' })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '评价失败' })
  }
})

router.post('/:id/chat', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    const { content, messageType = 'text' } = req.body
    
    if (!content) {
      return res.status(400).json({ error: '消息内容不能为空' })
    }
    
    const participant = await prisma.gameParticipant.findFirst({
      where: { gameId: id, userId: req.userId }
    })
    
    if (!participant) {
      return res.status(400).json({ error: '您未参与该对局' })
    }
    
    const message = await prisma.chatMessage.create({
      data: {
        gameId: id,
        userId: req.userId!,
        content,
        messageType
      },
      include: {
        user: {
          select: { id: true, nickname: true, avatar: true }
        }
      }
    })
    
    res.status(201).json(message)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '发送消息失败' })
  }
})

router.get('/:id/chat', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    const { before, limit = 50 } = req.query
    
    const participant = await prisma.gameParticipant.findFirst({
      where: { gameId: id, userId: req.userId }
    })
    
    if (!participant) {
      return res.status(400).json({ error: '您未参与该对局' })
    }
    
    const where: any = { gameId: id }
    if (before) {
      where.createdAt = { lt: new Date(before as string) }
    }
    
    const messages = await prisma.chatMessage.findMany({
      where,
      include: {
        user: {
          select: { id: true, nickname: true, avatar: true }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: Number(limit)
    })
    
    res.json(messages.reverse())
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取消息失败' })
  }
})

export default router
