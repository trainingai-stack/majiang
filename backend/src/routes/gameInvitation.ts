import { Router, Response } from 'express'
import { body, validationResult } from 'express-validator'
import prisma from '../db'
import { authMiddleware, AuthRequest } from '../middleware/auth'
import { CREDIT_LIMITS, ensureCreditAllowed } from '../utils/credit'

const router = Router()
const DEFAULT_EXPIRES_IN_MINUTES = 10
const MAX_INVITEES_PER_REQUEST = 20

router.get('/my', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    await expirePendingInvitations()

    const { status = 'PENDING', page = 1, limit = 20 } = req.query
    const where: any = { inviteeId: req.userId }
    if (status) {
      where.status = String(status)
    }

    const invitations = await prisma.gameInvitation.findMany({
      where,
      include: invitationInclude,
      orderBy: { createdAt: 'desc' },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit)
    })
    const total = await prisma.gameInvitation.count({ where })

    res.json({
      invitations: invitations.map(normalizeInvitation),
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取邀请列表失败' })
  }
})

router.get('/games/:gameId', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    await expirePendingInvitations(req.params.gameId)
    const game = await getGameOr404(req.params.gameId)
    if (!game) {
      return res.status(404).json({ error: '对局不存在' })
    }

    const isParticipant = game.participants.some(participant => participant.userId === req.userId)
    const isInvitee = game.invitations.some(invitation => invitation.inviteeId === req.userId)
    if (game.creatorId !== req.userId && !isParticipant && !isInvitee) {
      return res.status(403).json({ error: '无权查看该对局邀请' })
    }

    const invitations = await prisma.gameInvitation.findMany({
      where: { gameId: req.params.gameId },
      include: invitationInclude,
      orderBy: { createdAt: 'desc' }
    })

    res.json({ invitations: invitations.map(normalizeInvitation) })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取对局邀请失败' })
  }
})

router.get('/games/:gameId/candidates', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    await expirePendingInvitations(req.params.gameId)
    const game = await getGameOr404(req.params.gameId)
    if (!game) {
      return res.status(404).json({ error: '对局不存在' })
    }
    if (game.creatorId !== req.userId) {
      return res.status(403).json({ error: '只有创建者可以邀请麻友' })
    }

    const keyword = String(req.query.keyword || '').trim()
    const limit = Math.min(Number(req.query.limit || 20), 50)
    const filters = readRecommendationFilters(req.query)
    const excludedUserIds = new Set<string>([
      req.userId!,
      ...game.participants.map(participant => participant.userId),
      ...game.invitations
        .filter(invitation => invitation.status === 'PENDING')
        .map(invitation => invitation.inviteeId)
    ])

    const users = await prisma.user.findMany({
      where: {
        id: { notIn: [...excludedUserIds] },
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
      select: userSelect,
      orderBy: [{ creditScore: 'desc' }, { createdAt: 'desc' }],
      take: Math.max(limit * 4, 80)
    })

    const recommendedUsers = users
      .map(user => scoreUser(normalizeUser(user), filters))
      .filter(item => item.matchScore > 0 || !filters.hasStrictTagFilter)
      .sort((left, right) => {
        if (right.matchScore !== left.matchScore) {
          return right.matchScore - left.matchScore
        }
        return (right.creditScore || 0) - (left.creditScore || 0)
      })
      .slice(0, limit)

    res.json({ users: recommendedUsers })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取可邀请麻友失败' })
  }
})

router.post(
  '/games/:gameId',
  authMiddleware,
  body('inviteeIds').isArray({ min: 1, max: MAX_INVITEES_PER_REQUEST }),
  body('inviteeIds.*').isString().notEmpty(),
  body('expiresInMinutes').optional().isInt({ min: 1, max: 120 }),
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() })
      }

      await expirePendingInvitations(req.params.gameId)
      const game = await getGameOr404(req.params.gameId)
      if (!game) {
        return res.status(404).json({ error: '对局不存在' })
      }
      if (game.creatorId !== req.userId) {
        return res.status(403).json({ error: '只有创建者可以邀请麻友' })
      }
      const creditCheck = await ensureCreditAllowed(
        req.userId!,
        CREDIT_LIMITS.MIN_INVITE,
        '信用分过低，暂时不能邀请麻友'
      )
      if (!creditCheck.allowed) {
        return res.status(403).json(creditCheck)
      }
      if (game.status !== 'PENDING') {
        return res.status(400).json({ error: '该对局已开始或已结束' })
      }

      const availableSeats = game.maxPlayers - game.currentPlayers
      if (availableSeats <= 0) {
        return res.status(400).json({ error: '该对局已满员' })
      }

      const participantIds = new Set(game.participants.map(participant => participant.userId))
      const inviteeIds = unique((req.body.inviteeIds as string[])
        .filter(inviteeId => inviteeId !== req.userId && !participantIds.has(inviteeId)))
        .slice(0, availableSeats)

      if (inviteeIds.length === 0) {
        return res.status(400).json({ error: '没有可邀请的用户' })
      }

      const users = await prisma.user.findMany({
        where: { id: { in: inviteeIds } },
        select: { id: true }
      })
      const existingUserIds = new Set(users.map(user => user.id))
      const expiresInMinutes = Number(req.body.expiresInMinutes || DEFAULT_EXPIRES_IN_MINUTES)
      const expiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000)

      const invitations = []
      for (const inviteeId of inviteeIds.filter(id => existingUserIds.has(id))) {
        const invitation = await prisma.gameInvitation.upsert({
          where: {
            gameId_inviteeId: {
              gameId: game.id,
              inviteeId
            }
          },
          create: {
            gameId: game.id,
            inviterId: req.userId!,
            inviteeId,
            message: req.body.message || null,
            expiresAt
          },
          update: {
            inviterId: req.userId!,
            status: 'PENDING',
            message: req.body.message || null,
            expiresAt,
            respondedAt: null
          },
          include: invitationInclude
        })
        invitations.push(invitation)
      }

      res.status(201).json({ invitations: invitations.map(normalizeInvitation) })
    } catch (error) {
      console.error(error)
      res.status(500).json({ error: '发送邀请失败' })
    }
  }
)

router.post('/:id/respond', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    await expirePendingInvitations()

    const action = String(req.body.action || '').toUpperCase()
    if (!['ACCEPT', 'DECLINE'].includes(action)) {
      return res.status(400).json({ error: '响应类型不正确' })
    }

    const invitation = await prisma.gameInvitation.findUnique({
      where: { id: req.params.id },
      include: {
        game: {
          include: { participants: true }
        }
      }
    })

    if (!invitation) {
      return res.status(404).json({ error: '邀请不存在' })
    }
    if (invitation.inviteeId !== req.userId) {
      return res.status(403).json({ error: '无权响应该邀请' })
    }
    if (invitation.status !== 'PENDING') {
      return res.status(400).json({ error: '该邀请已失效' })
    }
    if (invitation.expiresAt.getTime() <= Date.now()) {
      const expired = await prisma.gameInvitation.update({
        where: { id: invitation.id },
        data: { status: 'EXPIRED', respondedAt: new Date() },
        include: invitationInclude
      })
      return res.status(400).json({ error: '该邀请已超时', invitation: normalizeInvitation(expired) })
    }

    if (action === 'DECLINE') {
      const declined = await prisma.gameInvitation.update({
        where: { id: invitation.id },
        data: { status: 'DECLINED', respondedAt: new Date() },
        include: invitationInclude
      })
      return res.json(normalizeInvitation(declined))
    }

    if (invitation.game.status !== 'PENDING') {
      return res.status(400).json({ error: '该对局已开始或已结束' })
    }
    if (invitation.game.participants.length >= invitation.game.maxPlayers) {
      const cancelled = await prisma.gameInvitation.update({
        where: { id: invitation.id },
        data: { status: 'CANCELLED', respondedAt: new Date() },
        include: invitationInclude
      })
      return res.status(400).json({ error: '该对局已满员', invitation: normalizeInvitation(cancelled) })
    }

    const existingParticipant = invitation.game.participants.find(participant => participant.userId === req.userId)
    if (!existingParticipant) {
      await prisma.gameParticipant.create({
        data: {
          gameId: invitation.gameId,
          userId: req.userId!,
          isCreator: false,
          isReady: false
        }
      })
      const updatedGame = await prisma.game.update({
        where: { id: invitation.gameId },
        data: { currentPlayers: { increment: 1 } }
      })

      if (updatedGame.currentPlayers >= updatedGame.maxPlayers) {
        await prisma.gameInvitation.updateMany({
          where: {
            gameId: invitation.gameId,
            status: 'PENDING',
            id: { not: invitation.id }
          },
          data: { status: 'CANCELLED', respondedAt: new Date() }
        })
      }
    }

    const accepted = await prisma.gameInvitation.update({
      where: { id: invitation.id },
      data: { status: 'ACCEPTED', respondedAt: new Date() },
      include: invitationInclude
    })

    res.json(normalizeInvitation(accepted))
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '响应邀请失败' })
  }
})

router.post('/:id/cancel', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    await expirePendingInvitations()
    const invitation = await prisma.gameInvitation.findUnique({
      where: { id: req.params.id },
      include: { game: true }
    })

    if (!invitation) {
      return res.status(404).json({ error: '邀请不存在' })
    }
    if (invitation.inviterId !== req.userId && invitation.game.creatorId !== req.userId) {
      return res.status(403).json({ error: '无权取消该邀请' })
    }
    if (invitation.status !== 'PENDING') {
      return res.status(400).json({ error: '该邀请已不能取消' })
    }

    const cancelled = await prisma.gameInvitation.update({
      where: { id: invitation.id },
      data: { status: 'CANCELLED', respondedAt: new Date() },
      include: invitationInclude
    })

    res.json(normalizeInvitation(cancelled))
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '取消邀请失败' })
  }
})

async function expirePendingInvitations(gameId?: string) {
  await prisma.gameInvitation.updateMany({
    where: {
      status: 'PENDING',
      expiresAt: { lte: new Date() },
      gameId
    },
    data: {
      status: 'EXPIRED',
      respondedAt: new Date()
    }
  })
}

async function getGameOr404(gameId: string) {
  return prisma.game.findUnique({
    where: { id: gameId },
    include: {
      participants: true,
      invitations: true
    }
  })
}

function unique(values: string[]) {
  return [...new Set(values.filter(Boolean))]
}

function normalizeInvitation(invitation: any) {
  return {
    ...invitation,
    invitee: invitation.invitee ? normalizeUser(invitation.invitee) : invitation.invitee,
    inviter: invitation.inviter ? normalizeUser(invitation.inviter) : invitation.inviter,
  }
}

function normalizeUser(user: any) {
  return {
    ...user,
    personalityTags: parseJsonArray(user.personalityTags),
    playStyleTags: parseJsonArray(user.playStyleTags),
    activeTimeTags: parseJsonArray(user.activeTimeTags),
    preferredGameTypes: parseJsonArray(user.preferredGameTypes),
    lifestyleTags: parseJsonArray(user.lifestyleTags),
  }
}

function parseJsonArray(value?: string | null): string[] {
  if (!value) return []

  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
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

function scoreUser(user: any, filters: ReturnType<typeof readRecommendationFilters>) {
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

const userSelect = {
  id: true,
  nickname: true,
  avatar: true,
  gender: true,
  region: true,
  skillLevel: true,
  gamePreference: true,
  personalityTags: true,
  playStyleTags: true,
  activeTimeTags: true,
  preferredGameTypes: true,
  lifestyleTags: true,
  creditScore: true,
  totalGames: true,
  winCount: true,
  isVerified: true,
  isAvatarVerified: true
}

const invitationInclude = {
  invitee: {
    select: userSelect
  },
  inviter: {
    select: userSelect
  },
  game: {
    select: {
      id: true,
      title: true,
      gameType: true,
      scheduledTime: true,
      maxPlayers: true,
      currentPlayers: true,
      status: true,
      isPrivate: true
    }
  }
}

export default router
