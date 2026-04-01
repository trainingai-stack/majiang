import { Router, Request, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import { authenticate, AuthRequest } from '../middleware/auth'

const router = Router()
const prisma = new PrismaClient()

router.post('/random', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id
    const { gameType, provinceCode, cityCode, districtCode } = req.body

    if (!gameType || !districtCode) {
      return res.status(400).json({ error: '请选择麻将种类和地区' })
    }

    await prisma.matchingPool.updateMany({
      where: {
        userId,
        status: 'PENDING'
      },
      data: {
        status: 'CANCELLED'
      }
    })

    const existingMatch = await prisma.matchingPool.findFirst({
      where: {
        matchType: 'RANDOM',
        status: 'PENDING',
        gameType,
        provinceCode,
        cityCode,
        districtCode,
        userId: { not: userId },
        expiresAt: { gt: new Date() }
      },
      include: {
        user: {
          select: {
            id: true,
            nickname: true,
            avatar: true
          }
        }
      }
    })

    if (existingMatch) {
      const game = await prisma.game.create({
        data: {
          creatorId: userId,
          title: `${gameType}匹配局`,
          gameType,
          maxPlayers: 4,
          currentPlayers: 2,
          scheduledTime: new Date(Date.now() + 2 * 60 * 60 * 1000),
          status: 'PENDING',
          description: '通过匹配系统自动创建的对局'
        }
      })

      await prisma.gameParticipant.createMany({
        data: [
          { gameId: game.id, userId, isCreator: true },
          { gameId: game.id, userId: existingMatch.userId, isCreator: false }
        ]
      })

      await prisma.matchingPool.update({
        where: { id: existingMatch.id },
        data: {
          status: 'MATCHED',
          matchedWith: userId,
          gameId: game.id
        }
      })

      return res.json({
        matched: true,
        gameId: game.id,
        matchedUser: existingMatch.user
      })
    }

    const match = await prisma.matchingPool.create({
      data: {
        userId,
        matchType: 'RANDOM',
        gameType,
        provinceCode,
        cityCode,
        districtCode,
        expiresAt: new Date(Date.now() + 30 * 60 * 1000)
      }
    })

    return res.json({
      matched: false,
      matchId: match.id
    })
  } catch (error) {
    console.error(error)
    return res.status(500).json({ error: '匹配失败' })
  }
})

router.post('/condition', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id
    const { gender, gameType, skillLevel, personalityTags } = req.body

    await prisma.matchingPool.updateMany({
      where: {
        userId,
        status: 'PENDING'
      },
      data: {
        status: 'CANCELLED'
      }
    })

    const whereClause: any = {
      matchType: 'CONDITION',
      status: 'PENDING',
      userId: { not: userId },
      expiresAt: { gt: new Date() }
    }

    if (gender) {
      whereClause.gender = gender
    }
    if (gameType) {
      whereClause.gameType = gameType
    }
    if (skillLevel) {
      whereClause.skillLevel = skillLevel
    }

    const existingMatches = await prisma.matchingPool.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
            gender: true,
            skillLevel: true
          }
        }
      }
    })

    let bestMatch = null

    if (personalityTags && personalityTags.length > 0) {
      for (const match of existingMatches) {
        if (match.personalityTags) {
          const matchTags = JSON.parse(match.personalityTags)
          const commonTags = personalityTags.filter((tag: string) => matchTags.includes(tag))
          if (commonTags.length > 0) {
            bestMatch = match
            break
          }
        }
      }
    }

    if (!bestMatch && existingMatches.length > 0) {
      bestMatch = existingMatches[0]
    }

    if (bestMatch) {
      const finalGameType = gameType || bestMatch.gameType || 'OTHER'

      const game = await prisma.game.create({
        data: {
          creatorId: userId,
          title: `${finalGameType}匹配局`,
          gameType: finalGameType,
          maxPlayers: 4,
          currentPlayers: 2,
          scheduledTime: new Date(Date.now() + 2 * 60 * 60 * 1000),
          status: 'PENDING',
          description: '通过条件匹配系统自动创建的对局'
        }
      })

      await prisma.gameParticipant.createMany({
        data: [
          { gameId: game.id, userId, isCreator: true },
          { gameId: game.id, userId: bestMatch.userId, isCreator: false }
        ]
      })

      await prisma.matchingPool.update({
        where: { id: bestMatch.id },
        data: {
          status: 'MATCHED',
          matchedWith: userId,
          gameId: game.id
        }
      })

      return res.json({
        matched: true,
        gameId: game.id,
        matchedUser: bestMatch.user
      })
    }

    const match = await prisma.matchingPool.create({
      data: {
        userId,
        matchType: 'CONDITION',
        gender,
        gameType,
        skillLevel,
        personalityTags: personalityTags ? JSON.stringify(personalityTags) : null,
        expiresAt: new Date(Date.now() + 30 * 60 * 1000)
      }
    })

    return res.json({
      matched: false,
      matchId: match.id
    })
  } catch (error) {
    console.error(error)
    return res.status(500).json({ error: '匹配失败' })
  }
})

router.get('/my-matches', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id

    const matchedPool = await prisma.matchingPool.findMany({
      where: {
        OR: [
          { userId, status: 'MATCHED' },
          { matchedWith: userId, status: 'MATCHED' }
        ],
        gameId: { not: null }
      },
      orderBy: {
        updatedAt: 'desc'
      }
    })

    const gameIds = matchedPool
      .filter(p => p.gameId)
      .map(p => p.gameId as string)

    if (gameIds.length === 0) {
      return res.json({ games: [] })
    }

    const games = await prisma.game.findMany({
      where: {
        id: { in: gameIds }
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                nickname: true,
                avatar: true
              }
            }
          }
        }
      }
    })

    const result = games.map(game => ({
      id: game.id,
      title: game.title,
      gameType: game.gameType,
      maxPlayers: game.maxPlayers,
      currentPlayers: game.currentPlayers,
      scheduledTime: game.scheduledTime,
      location: game.location,
      status: game.status,
      participants: game.participants.map(part => ({
        id: part.id,
        userId: part.userId,
        nickname: part.user.nickname,
        avatar: part.user.avatar,
        isCreator: part.isCreator
      }))
    }))

    return res.json({ games: result })
  } catch (error) {
    console.error(error)
    return res.status(500).json({ error: '获取匹配列表失败' })
  }
})

router.get('/status', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id

    const pendingMatch = await prisma.matchingPool.findFirst({
      where: {
        userId,
        status: 'PENDING',
        expiresAt: { gt: new Date() }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    if (!pendingMatch) {
      return res.json(null)
    }

    return res.json({
      id: pendingMatch.id,
      type: pendingMatch.matchType.toLowerCase(),
      gameType: pendingMatch.gameType,
      provinceCode: pendingMatch.provinceCode,
      cityCode: pendingMatch.cityCode,
      districtCode: pendingMatch.districtCode,
      gender: pendingMatch.gender,
      skillLevel: pendingMatch.skillLevel,
      personalityTags: pendingMatch.personalityTags ? JSON.parse(pendingMatch.personalityTags) : [],
      createdAt: pendingMatch.createdAt
    })
  } catch (error) {
    console.error(error)
    return res.status(500).json({ error: '获取匹配状态失败' })
  }
})

router.post('/cancel', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id

    await prisma.matchingPool.updateMany({
      where: {
        userId,
        status: 'PENDING'
      },
      data: {
        status: 'CANCELLED'
      }
    })

    return res.json({ success: true })
  } catch (error) {
    console.error(error)
    return res.status(500).json({ error: '取消匹配失败' })
  }
})

export default router
