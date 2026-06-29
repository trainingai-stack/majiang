import { Router, Response } from 'express'
import prisma from '../db'
import { authMiddleware, AuthRequest } from '../middleware/auth'
import {
  normalizeIdCard,
  normalizeRealName,
  validateRealNameInput,
  verifyRealNameIdentity
} from '../services/realNameVerification'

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
      personalityTags: parseJsonArray(user.personalityTags),
      playStyleTags: parseJsonArray(user.playStyleTags),
      activeTimeTags: parseJsonArray(user.activeTimeTags),
      preferredGameTypes: parseJsonArray(user.preferredGameTypes),
      lifestyleTags: parseJsonArray(user.lifestyleTags),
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
    const {
      nickname,
      avatar,
      gender,
      age,
      region,
      bio,
      gamePreference,
      skillLevel,
      personalityTags,
      playStyleTags,
      activeTimeTags,
      preferredGameTypes,
      lifestyleTags
    } = req.body
    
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
        personalityTags: stringifyTags(personalityTags),
        playStyleTags: stringifyTags(playStyleTags),
        activeTimeTags: stringifyTags(activeTimeTags),
        preferredGameTypes: stringifyTags(preferredGameTypes),
        lifestyleTags: stringifyTags(lifestyleTags)
      }
    })
    
    res.json(user)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '更新用户信息失败' })
  }
})

async function verifyCurrentUserRealName(req: AuthRequest, res: Response) {
  try {
    const realName = normalizeRealName(req.body.realName)
    const idCard = normalizeIdCard(req.body.idCard)
    const validationError = validateRealNameInput(realName, idCard)

    if (validationError) {
      return res.status(400).json({ error: validationError })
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

    const result = await verifyRealNameIdentity({
      realName,
      idCard
    })

    await prisma.user.update({
      where: { id: req.userId },
      data: {
        realName: result.realName,
        idCard: result.idCard,
        isVerified: true
      }
    })

    res.json({
      message: '实名认证成功',
      isVerified: true,
      requestId: result.requestId
    })
  } catch (error: any) {
    console.error(error)
    const status = /未配置|required/i.test(error.message || '') ? 503 : 400
    res.status(status).json({ error: error.message || '实名认证失败' })
  }
}

router.post('/verify-realname', authMiddleware, verifyCurrentUserRealName)
router.post('/realname-verifications/verify', authMiddleware, verifyCurrentUserRealName)

router.post('/avatar-verifications', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const avatarUrl = String(req.body.avatarUrl || '').trim()
    if (!avatarUrl) {
      return res.status(400).json({ error: '头像地址不能为空' })
    }

    const audit = await prisma.avatarAudit.create({
      data: {
        userId: req.userId!,
        avatarUrl,
        status: 'PENDING',
      },
    })

    await prisma.user.update({
      where: { id: req.userId! },
      data: {
        avatar: avatarUrl,
        isAvatarVerified: false,
      },
    })

    res.status(201).json(audit)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '提交头像审核失败' })
  }
})

router.get('/avatar-verifications/my', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const audits = await prisma.avatarAudit.findMany({
      where: { userId: req.userId! },
      orderBy: { createdAt: 'desc' },
      take: 20,
    })
    res.json({ audits })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取头像审核记录失败' })
  }
})

router.get('/avatar-verifications/pending', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (req.user?.role !== 'ADMIN') {
      return res.status(403).json({ error: '无权审核头像' })
    }
    const audits = await prisma.avatarAudit.findMany({
      where: { status: 'PENDING' },
      include: { user: { select: { id: true, nickname: true, phone: true, avatar: true } } },
      orderBy: { createdAt: 'asc' },
      take: 100,
    })
    res.json({ audits })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取待审头像失败' })
  }
})

router.post('/avatar-verifications/:id/review', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const reviewKey = process.env.AVATAR_REVIEW_KEY || 'majiang-local-avatar-review-key'
    const canReview = req.user?.role === 'ADMIN' || req.body.reviewKey === reviewKey
    if (!canReview) {
      return res.status(403).json({ error: '无权审核头像' })
    }

    const decision = String(req.body.decision || '').toUpperCase()
    if (!['APPROVE', 'REJECT'].includes(decision)) {
      return res.status(400).json({ error: '审核结果不正确' })
    }

    const audit = await prisma.avatarAudit.findUnique({ where: { id: req.params.id } })
    if (!audit) {
      return res.status(404).json({ error: '头像审核记录不存在' })
    }

    const status = decision === 'APPROVE' ? 'APPROVED' : 'REJECTED'
    const updated = await prisma.avatarAudit.update({
      where: { id: audit.id },
      data: {
        status,
        reason: req.body.reason || null,
        reviewerId: req.userId,
        reviewedAt: new Date(),
      },
    })

    if (status === 'APPROVED') {
      await prisma.user.update({
        where: { id: audit.userId },
        data: {
          avatar: audit.avatarUrl,
          isAvatarVerified: true,
        },
      })
    } else {
      await prisma.user.update({
        where: { id: audit.userId },
        data: { isAvatarVerified: false },
      })
    }

    res.json(updated)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '审核头像失败' })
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

router.get('/recommendations', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const filters = readRecommendationFilters(req.query)
    const keyword = String(req.query.keyword || '').trim()
    const page = Number(req.query.page || 1)
    const limit = Math.min(Number(req.query.limit || 20), 50)
    const skip = Math.max(page - 1, 0) * limit

    const blacklist = await prisma.blacklist.findMany({
      where: { ownerId: req.userId },
      select: { targetId: true }
    })
    const blockedUserIds = blacklist.map(item => item.targetId)

    const users = await prisma.user.findMany({
      where: {
        id: { notIn: [req.userId!, ...blockedUserIds] },
        role: 'USER',
        gender: filters.gender || undefined,
        skillLevel: filters.skillLevel || undefined,
        creditScore: filters.minCreditScore ? { gte: filters.minCreditScore } : undefined,
        OR: keyword
          ? [
              { nickname: { contains: keyword } },
              { phone: { contains: keyword } },
              { region: { contains: keyword } }
            ]
          : undefined
      },
      select: recommendationUserSelect,
      orderBy: [{ creditScore: 'desc' }, { createdAt: 'desc' }],
      take: Math.max(limit * 4, 80)
    })

    const recommendedUsers = users
      .map(user => scoreRecommendedUser(normalizeRecommendedUser(user), filters))
      .filter(user => user.matchScore > 0 || !filters.hasStrictTagFilter)
      .sort((left, right) => {
        if (right.matchScore !== left.matchScore) {
          return right.matchScore - left.matchScore
        }
        return (right.creditScore || 0) - (left.creditScore || 0)
      })

    const pagedUsers = recommendedUsers.slice(skip, skip + limit)

    res.json({
      users: pagedUsers,
      pagination: {
        page,
        limit,
        total: recommendedUsers.length,
        totalPages: Math.ceil(recommendedUsers.length / limit)
      }
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取推荐麻友失败' })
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
        personalityTags: true,
        playStyleTags: true,
        activeTimeTags: true,
        preferredGameTypes: true,
        lifestyleTags: true,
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
      personalityTags: parseJsonArray(user.personalityTags),
      playStyleTags: parseJsonArray(user.playStyleTags),
      activeTimeTags: parseJsonArray(user.activeTimeTags),
      preferredGameTypes: parseJsonArray(user.preferredGameTypes),
      lifestyleTags: parseJsonArray(user.lifestyleTags),
      avgRating: avgRating._avg.rating || 0,
      reviewCount
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取用户信息失败' })
  }
})

function parseJsonArray(value?: string | null): string[] {
  if (!value) return []

  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function stringifyTags(value: unknown): string | null {
  if (!Array.isArray(value) || value.length === 0) {
    return null
  }

  return JSON.stringify(value.filter(item => typeof item === 'string' && item.trim()))
}

function readRecommendationFilters(query: any) {
  const playStyleTags = readList(query.playStyleTags)
  const activeTimeTags = readList(query.activeTimeTags)
  const preferredGameTypes = unique([
    ...readList(query.preferredGameTypes),
    ...readList(query.gameType)
  ])
  const lifestyleTags = readList(query.lifestyleTags)

  return {
    gender: query.gender ? String(query.gender) : undefined,
    skillLevel: query.skillLevel ? String(query.skillLevel) : undefined,
    minCreditScore: query.minCreditScore ? Number(query.minCreditScore) : undefined,
    playStyleTags,
    activeTimeTags,
    preferredGameTypes,
    lifestyleTags,
    hasStrictTagFilter: playStyleTags.length > 0
      || activeTimeTags.length > 0
      || preferredGameTypes.length > 0
      || lifestyleTags.length > 0
  }
}

function readList(value: unknown): string[] {
  if (!value) return []
  if (Array.isArray(value)) {
    return value.flatMap(item => readList(item))
  }

  return String(value)
    .split(',')
    .map(item => item.trim())
    .filter(Boolean)
}

function unique(values: string[]) {
  return [...new Set(values.filter(Boolean))]
}

function normalizeRecommendedUser(user: any) {
  return {
    ...user,
    personalityTags: parseJsonArray(user.personalityTags),
    playStyleTags: parseJsonArray(user.playStyleTags),
    activeTimeTags: parseJsonArray(user.activeTimeTags),
    preferredGameTypes: parseJsonArray(user.preferredGameTypes),
    lifestyleTags: parseJsonArray(user.lifestyleTags),
  }
}

function scoreRecommendedUser(user: any, filters: ReturnType<typeof readRecommendationFilters>) {
  const matchReasons: string[] = []
  let matchScore = 0

  const preferredGameMatches = intersect(filters.preferredGameTypes, [
    user.gamePreference,
    ...(user.preferredGameTypes || [])
  ])
  if (preferredGameMatches.length > 0) {
    matchScore += preferredGameMatches.length * 5
    matchReasons.push(`玩法匹配：${preferredGameMatches.join('、')}`)
  }

  const activeTimeMatches = intersect(filters.activeTimeTags, user.activeTimeTags || [])
  if (activeTimeMatches.length > 0) {
    matchScore += activeTimeMatches.length * 4
    matchReasons.push(`时间匹配：${activeTimeMatches.join('、')}`)
  }

  const playStyleMatches = intersect(filters.playStyleTags, user.playStyleTags || [])
  if (playStyleMatches.length > 0) {
    matchScore += playStyleMatches.length * 3
    matchReasons.push(`打法匹配：${playStyleMatches.join('、')}`)
  }

  const lifestyleMatches = intersect(filters.lifestyleTags, user.lifestyleTags || [])
  if (lifestyleMatches.length > 0) {
    matchScore += lifestyleMatches.length * 2
    matchReasons.push(`偏好匹配：${lifestyleMatches.join('、')}`)
  }

  if (filters.skillLevel && user.skillLevel === filters.skillLevel) {
    matchScore += 2
    matchReasons.push('水平匹配')
  }

  if (filters.minCreditScore && user.creditScore >= filters.minCreditScore) {
    matchScore += 1
    matchReasons.push(`信用分 ${user.creditScore}`)
  }

  if (!filters.hasStrictTagFilter && matchReasons.length === 0) {
    matchReasons.push(`信用分 ${user.creditScore || 100}`)
  }

  return {
    ...user,
    matchScore,
    matchReasons
  }
}

function intersect(left: string[], right: string[]) {
  const rightSet = new Set((right || []).filter(Boolean))
  return left.filter(item => rightSet.has(item))
}

const recommendationUserSelect = {
  id: true,
  nickname: true,
  avatar: true,
  gender: true,
  region: true,
  gamePreference: true,
  skillLevel: true,
  personalityTags: true,
  playStyleTags: true,
  activeTimeTags: true,
  preferredGameTypes: true,
  lifestyleTags: true,
  creditScore: true,
  totalGames: true,
  winCount: true,
  isVerified: true,
  isAvatarVerified: true,
  createdAt: true
}

export default router
