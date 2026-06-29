import { Router, Response } from 'express'
import { body, validationResult } from 'express-validator'
import prisma from '../db'
import { authMiddleware, AuthRequest } from '../middleware/auth'
import { CREDIT_LIMITS, ensureCreditAllowed } from '../utils/credit'
import { logGameSecurityEvent } from '../utils/security'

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

router.get('/:id/im-channel', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    const participant = await prisma.gameParticipant.findFirst({
      where: { gameId: id, userId: req.userId }
    })

    if (!participant) {
      return res.status(403).json({ error: '只有对局参与者可以进入聊天' })
    }

    const rows = await prisma.$queryRawUnsafe<Array<{ imChannelId: string | null }>>(
      'SELECT "imChannelId" FROM "Game" WHERE "id" = ? LIMIT 1',
      id
    )
    if (!rows.length) {
      return res.status(404).json({ error: '对局不存在' })
    }

    res.json({ gameId: id, imChannelId: rows[0].imChannelId || null })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取聊天房间失败' })
  }
})

router.post('/:id/im-channel', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    const { imChannelId, replace } = req.body
    if (!imChannelId || typeof imChannelId !== 'string') {
      return res.status(400).json({ error: 'IM 房间 ID 不能为空' })
    }

    const participant = await prisma.gameParticipant.findFirst({
      where: { gameId: id, userId: req.userId }
    })
    if (!participant) {
      return res.status(403).json({ error: '只有对局参与者可以绑定聊天房间' })
    }

    const rows = await prisma.$queryRawUnsafe<Array<{ imChannelId: string | null }>>(
      'SELECT "imChannelId" FROM "Game" WHERE "id" = ? LIMIT 1',
      id
    )
    if (!rows.length) {
      return res.status(404).json({ error: '对局不存在' })
    }

    const existingChannelId = rows[0].imChannelId
    if (existingChannelId && !replace) {
      return res.json({ gameId: id, imChannelId: existingChannelId })
    }

    await prisma.$executeRawUnsafe(
      'UPDATE "Game" SET "imChannelId" = ? WHERE "id" = ?',
      imChannelId,
      id
    )

    res.json({ gameId: id, imChannelId })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '绑定聊天房间失败' })
  }
})

router.post('/:id/booking', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    const orderId = String(req.body.orderId || '').trim()
    if (!orderId) {
      return res.status(400).json({ error: '缺少订单 ID' })
    }

    const participant = await prisma.gameParticipant.findFirst({
      where: { gameId: id, userId: req.userId, isCreator: true }
    })
    if (!participant) {
      return res.status(403).json({ error: '只有房主可以为组局绑定订房' })
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { merchant: true, room: true }
    })
    if (!order) {
      return res.status(404).json({ error: '订单不存在' })
    }
    if (order.userId !== req.userId) {
      return res.status(403).json({ error: '无权绑定此订单' })
    }
    if (!['PENDING_CHECKIN', 'ONGOING'].includes(order.status)) {
      return res.status(400).json({ error: '订单支付后才能同步到组局' })
    }

    const scheduledDate = order.scheduledDate.toISOString().slice(0, 10)
    const scheduledTime = buildScheduledDateTime(scheduledDate, order.startTime)
    const location = buildBookingLocation(order)

    const game = await prisma.game.update({
      where: { id },
      data: {
        merchantId: order.merchantId,
        roomId: order.roomId,
        location,
        scheduledTime,
        duration: order.duration
      }
    })

    const content = `房主已订房：${location}，时间 ${scheduledDate} ${order.startTime}-${order.endTime}。`
    await prisma.chatMessage.create({
      data: {
        gameId: id,
        userId: req.userId!,
        content,
        messageType: 'system'
      }
    })

    res.json({ game, message: content })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '同步订房到组局失败' })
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
                isVerified: true,
                gender: true,
                personalityTags: true,
                playStyleTags: true,
                activeTimeTags: true,
                preferredGameTypes: true,
                lifestyleTags: true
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

    const [merchant, room] = await Promise.all([
      game.merchantId
        ? prisma.merchant.findUnique({
          where: { id: game.merchantId },
          select: { id: true, name: true, address: true, phone: true }
        })
        : null,
      game.roomId
        ? prisma.room.findUnique({
          where: { id: game.roomId },
          select: { id: true, name: true, capacity: true, hourlyPrice: true }
        })
        : null
    ])
    
    const participantsWithTags = game.participants.map(p => ({
      ...p,
      user: {
        ...p.user,
        personalityTags: parseJsonArray(p.user.personalityTags),
        playStyleTags: parseJsonArray(p.user.playStyleTags),
        activeTimeTags: parseJsonArray(p.user.activeTimeTags),
        preferredGameTypes: parseJsonArray(p.user.preferredGameTypes),
        lifestyleTags: parseJsonArray(p.user.lifestyleTags)
      }
    }))

    res.json({ 
      ...game, 
      participants: participantsWithTags,
      merchant,
      room,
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
  body('gameType').trim().notEmpty().withMessage('麻将类型不能为空'),
  body('scheduledTime').isISO8601(),
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() })
      }

      const creditCheck = await ensureCreditAllowed(
        req.userId!,
        CREDIT_LIMITS.MIN_CREATE_GAME,
        '信用分过低，暂时不能发起组局'
      )
      if (!creditCheck.allowed) {
        return res.status(403).json(creditCheck)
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
          deposit: null,
          fee: null,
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

      await logGameSecurityEvent({
        gameId: game.id,
        userId: req.userId,
        eventType: 'GAME_CREATED',
        title: '对局创建',
        detail: '创建者发起组局，系统开始记录关键操作',
        metadata: { gameType, maxPlayers }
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

    const creditCheck = await ensureCreditAllowed(
      req.userId!,
      CREDIT_LIMITS.MIN_JOIN_GAME,
      '信用分过低，暂时不能加入组局'
    )
    if (!creditCheck.allowed) {
      return res.status(403).json(creditCheck)
    }
    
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
    
    const updatedGame = await prisma.game.update({
      where: { id },
      data: { currentPlayers: { increment: 1 } }
    })

    if (updatedGame.currentPlayers >= updatedGame.maxPlayers) {
      await prisma.gameInvitation.updateMany({
        where: { gameId: id, status: 'PENDING' },
        data: { status: 'CANCELLED', respondedAt: new Date() }
      })
    }

    await logGameSecurityEvent({
      gameId: id,
      userId: req.userId,
      eventType: 'PLAYER_JOINED',
      title: '玩家加入',
      detail: '参与者加入对局',
      metadata: { currentPlayers: updatedGame.currentPlayers, maxPlayers: updatedGame.maxPlayers }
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
      await prisma.game.update({
        where: { id },
        data: { status: 'CANCELLED', currentPlayers: 0 }
      })

      await prisma.gameInvitation.updateMany({
        where: { gameId: id, status: 'PENDING' },
        data: { status: 'CANCELLED', respondedAt: new Date() }
      })

      await logGameSecurityEvent({
        gameId: id,
        userId: req.userId,
        eventType: 'PLAYER_LEFT',
        severity: game.status === 'ONGOING' ? 'WARNING' : 'INFO',
        title: '玩家退出',
        detail: game.status === 'ONGOING' ? '对局进行中有玩家退出，已记录用于争议追溯' : '最后一名参与者退出，对局已取消',
        metadata: { remainingPlayers: 0, gameDeleted: false }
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

      await logGameSecurityEvent({
        gameId: id,
        userId: req.userId,
        eventType: 'PLAYER_LEFT',
        severity: game.status === 'ONGOING' ? 'WARNING' : 'INFO',
        title: '玩家退出',
        detail: game.status === 'ONGOING' ? '对局进行中有玩家退出，已记录用于争议追溯' : '参与者退出对局',
        metadata: { remainingPlayers }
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
    
    res.json({ message: '已退出对局', gameDeleted: false, gameCancelled: remainingPlayers === 0 })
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

    await logGameSecurityEvent({
      gameId: id,
      userId: req.userId,
      eventType: updated.isReady ? 'PLAYER_READY' : 'PLAYER_UNREADY',
      title: updated.isReady ? '玩家准备' : '取消准备',
      detail: updated.isReady ? '参与者已确认准备' : '参与者取消准备状态'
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

    await prisma.gameInvitation.updateMany({
      where: { gameId: id, status: 'PENDING' },
      data: { status: 'CANCELLED', respondedAt: new Date() }
    })

    await logGameSecurityEvent({
      gameId: id,
      userId: req.userId,
      eventType: 'GAME_CANCELLED',
      severity: 'NOTICE',
      title: '对局取消',
      detail: '创建者取消对局，系统已记录取消操作'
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

    await prisma.gameInvitation.updateMany({
      where: { gameId: id, status: 'PENDING' },
      data: { status: 'CANCELLED', respondedAt: new Date() }
    })

    await logGameSecurityEvent({
      gameId: id,
      userId: req.userId,
      eventType: 'GAME_STARTED',
      severity: 'NOTICE',
      title: '对局开始',
      detail: '所有参与者已准备，对局进入进行中',
      metadata: { participantCount: game.participants.length }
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
    const { scores, replayEvents } = req.body
    
    const participant = await prisma.gameParticipant.findFirst({
      where: { gameId: id, userId: req.userId, isCreator: true }
    })
    
    if (!participant) {
      return res.status(403).json({ error: '只有创建者可以结束对局' })
    }
    
    const settlementInput = Array.isArray(scores) ? scores : []
    const normalizedSettlement = []
    if (settlementInput.length > 0) {
      const gameParticipants = await prisma.gameParticipant.findMany({
        where: { gameId: id },
        select: { id: true, userId: true },
      })
      const participantById = new Map(gameParticipants.map(item => [item.id, item]))

      for (const item of settlementInput) {
        const participantId = String(item.participantId || '')
        const targetParticipant = participantById.get(participantId)
        if (!targetParticipant) {
          return res.status(400).json({ error: '结算参与者不属于当前对局' })
        }
        const score = Number(item.score ?? item.totalScore ?? 0)
        const bonusScore = Number(item.bonusScore || 0)
        const penaltyScore = Number(item.penaltyScore || 0)
        const baseScore = Number(item.baseScore ?? score - bonusScore - penaltyScore)
        normalizedSettlement.push({
          participantId,
          userId: targetParticipant.userId,
          score,
          bonusScore,
          penaltyScore,
          baseScore,
          detail: item.detail,
        })
      }

      const maxScore = Math.max(...normalizedSettlement.map(item => item.score))
      
      for (const item of normalizedSettlement) {
        await prisma.gameParticipant.update({
          where: { id: item.participantId },
          data: {
            score: item.score,
            isWinner: item.score === maxScore
          }
        })
        
        await prisma.user.update({
          where: { id: item.userId },
          data: {
            totalGames: { increment: 1 },
            totalScore: { increment: item.score },
            winCount: item.score === maxScore ? { increment: 1 } : undefined
          }
        })
      }

      const rankedScores = [...normalizedSettlement]
        .sort((left, right) => right.score - left.score)

      for (const item of rankedScores) {
        await prisma.gameSettlementItem.upsert({
          where: {
            gameId_participantId: {
              gameId: id,
              participantId: item.participantId,
            },
          },
          create: {
            gameId: id,
            participantId: item.participantId,
            userId: item.userId,
            baseScore: item.baseScore,
            bonusScore: item.bonusScore,
            penaltyScore: item.penaltyScore,
            totalScore: item.score,
            rank: rankedScores.findIndex(scoreItem => scoreItem.participantId === item.participantId) + 1,
            isWinner: item.score === maxScore,
            detail: item.detail ? JSON.stringify(item.detail) : null,
          },
          update: {
            userId: item.userId,
            baseScore: item.baseScore,
            bonusScore: item.bonusScore,
            penaltyScore: item.penaltyScore,
            totalScore: item.score,
            rank: rankedScores.findIndex(scoreItem => scoreItem.participantId === item.participantId) + 1,
            isWinner: item.score === maxScore,
            detail: item.detail ? JSON.stringify(item.detail) : null,
          },
        })
      }
    }
    
    const updated = await prisma.game.update({
      where: { id },
      data: { status: 'FINISHED' }
    })

    await logGameSecurityEvent({
      gameId: id,
      userId: req.userId,
      eventType: 'GAME_FINISHED',
      severity: 'NOTICE',
      title: '对局结束',
      detail: '创建者提交结算，对局已结束',
      metadata: {
        scoreCount: Array.isArray(scores) ? scores.length : 0
      }
    })

    await prisma.gameReplayEvent.create({
      data: {
        gameId: id,
        userId: req.userId,
        eventType: 'SETTLEMENT_SUBMITTED',
        title: '提交结算',
        detail: '创建者提交对局结算明细，系统已记录用于纠纷追溯',
        payload: JSON.stringify({ scoreCount: settlementInput.length }),
      },
    })

    if (Array.isArray(replayEvents)) {
      for (const event of replayEvents.slice(0, 50)) {
        await prisma.gameReplayEvent.create({
          data: {
            gameId: id,
            userId: event.userId || req.userId,
            eventType: String(event.eventType || 'CUSTOM'),
            title: String(event.title || '关键操作').slice(0, 80),
            detail: event.detail ? String(event.detail).slice(0, 500) : null,
            payload: event.payload ? JSON.stringify(event.payload) : null,
            occurredAt: event.occurredAt ? new Date(event.occurredAt) : new Date(),
          },
        })
      }
    }
    
    res.json(updated)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '结束对局失败' })
  }
})

router.get('/:id/settlement', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    const participant = await prisma.gameParticipant.findFirst({
      where: { gameId: id, userId: req.userId },
    })
    if (!participant) {
      return res.status(403).json({ error: '只有对局参与者可以查看结算明细' })
    }

    const game = await prisma.game.findUnique({
      where: { id },
      include: {
        participants: {
          include: {
            user: { select: { id: true, nickname: true, avatar: true } },
            settlementItems: true,
          },
          orderBy: { score: 'desc' },
        },
      },
    })
    if (!game) {
      return res.status(404).json({ error: '对局不存在' })
    }

    const items = game.participants.map(item => {
      const settlement = item.settlementItems[0]
      return settlement
        ? {
          ...settlement,
          detail: parseJson(settlement.detail),
          user: item.user,
        }
        : {
          id: item.id,
          gameId: id,
          participantId: item.id,
          userId: item.userId,
          baseScore: item.score || 0,
          bonusScore: 0,
          penaltyScore: 0,
          totalScore: item.score || 0,
          rank: null,
          isWinner: item.isWinner,
          detail: null,
          user: item.user,
        }
    })

    res.json({
      gameId: id,
      status: game.status,
      title: game.title,
      items,
      winnerIds: items.filter(item => item.isWinner).map(item => item.userId),
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取结算明细失败' })
  }
})

router.get('/:id/replay', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    const participant = await prisma.gameParticipant.findFirst({
      where: { gameId: id, userId: req.userId },
    })
    if (!participant) {
      return res.status(403).json({ error: '只有对局参与者可以查看回放记录' })
    }

    const [replayEvents, securityEvents] = await Promise.all([
      prisma.gameReplayEvent.findMany({
        where: { gameId: id },
        orderBy: { occurredAt: 'asc' },
        take: 200,
      }),
      prisma.gameSecurityEvent.findMany({
        where: { gameId: id },
        orderBy: { createdAt: 'asc' },
        take: 200,
        include: { user: { select: { id: true, nickname: true, avatar: true } } },
      }),
    ])

    const timeline = [
      ...securityEvents.map(event => ({
        id: event.id,
        source: 'security',
        eventType: event.eventType,
        title: event.title,
        detail: event.detail,
        userId: event.userId,
        user: event.user,
        payload: parseJson(event.metadata),
        occurredAt: event.createdAt,
      })),
      ...replayEvents.map(event => ({
        id: event.id,
        source: 'replay',
        eventType: event.eventType,
        title: event.title,
        detail: event.detail,
        userId: event.userId,
        payload: parseJson(event.payload),
        occurredAt: event.occurredAt,
      })),
    ].sort((left, right) => new Date(left.occurredAt).getTime() - new Date(right.occurredAt).getTime())

    res.json({ gameId: id, events: timeline })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取回放记录失败' })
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

    const creditCheck = await ensureCreditAllowed(
      req.userId!,
      CREDIT_LIMITS.MIN_CHAT,
      '信用分过低，暂时不能在对局内发言'
    )
    if (!creditCheck.allowed) {
      return res.status(403).json(creditCheck)
    }
    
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

function parseJsonArray(value?: string | null): string[] {
  if (!value) return []

  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function parseJson(value?: string | null) {
  if (!value) return null
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}

function buildBookingLocation(order: {
  merchant?: { name?: string | null; address?: string | null } | null
  room?: { name?: string | null } | null
}) {
  const merchantName = order.merchant?.name || '已订棋牌室'
  const roomName = order.room?.name || '已订房间'
  const address = order.merchant?.address ? ` · ${order.merchant.address}` : ''
  return `${merchantName} · ${roomName}${address}`
}

function buildScheduledDateTime(date: string, time: string) {
  const [hour = '08', minute = '00'] = String(time || '').split(':')
  return new Date(`${date}T${hour.padStart(2, '0')}:${minute.padStart(2, '0')}:00`)
}
