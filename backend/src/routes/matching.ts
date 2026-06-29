import { Router, Request, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import { authenticate, AuthRequest } from '../middleware/auth'
import { cancelExpiredMatches, getMatchExpiresAt } from '../services/matchingRules'

const router = Router()
const prisma = new PrismaClient()

router.post('/random', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id
    const { gameType, provinceCode, cityCode, districtCode } = req.body
    await cancelExpiredMatches(prisma)

    if (!gameType || !districtCode) {
      return res.status(400).json({ error: '请选择麻将种类和地区' })
    }

    const userPendingMatches = await getActiveUserPendingMatches(userId)
    const reusableMatch = userPendingMatches.find(match => isSamePendingRandomMatch(match, {
      gameType,
      provinceCode,
      cityCode,
      districtCode
    }))

    if (reusableMatch) {
      await cancelOtherUserPendingMatches(userId, reusableMatch.id)
      return res.json({
        matched: false,
        matchId: reusableMatch.id
      })
    }

    await cancelUserPendingMatches(userId)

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
          gameId: game.id,
          expiresAt: await getMatchExpiresAt(prisma, 'matchedGame')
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
        expiresAt: await getMatchExpiresAt(prisma, 'pending')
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
    await cancelExpiredMatches(prisma)
    const {
      gender,
      gameType,
      skillLevel,
      personalityTags,
      playStyleTags,
      activeTimeTags,
      preferredGameTypes,
      lifestyleTags,
      quickMode,
      provinceCode,
      cityCode,
      districtCode
    } = req.body

    if (!districtCode) {
      return res.status(400).json({ error: '请先选择广场区域' })
    }

    const criteria = normalizeMatchCriteria({
      quickMode,
      gameType,
      personalityTags,
      playStyleTags,
      activeTimeTags,
      preferredGameTypes,
      lifestyleTags
    })

    const userPendingMatches = await getActiveUserPendingMatches(userId)
    const reusableMatch = userPendingMatches.find(match => isSamePendingConditionMatch(match, {
      provinceCode,
      cityCode,
      districtCode,
      gender,
      gameType,
      skillLevel,
      criteria
    }))

    if (reusableMatch) {
      await cancelOtherUserPendingMatches(userId, reusableMatch.id)
      return res.json({
        matched: false,
        matchId: reusableMatch.id
      })
    }

    await cancelUserPendingMatches(userId)

    const whereClause: any = {
      matchType: 'CONDITION',
      status: 'PENDING',
      userId: { not: userId },
      expiresAt: { gt: new Date() },
      provinceCode,
      cityCode,
      districtCode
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

    let existingMatches = await prisma.matchingPool.findMany({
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

    if (criteria.quickMode === 'familiar') {
      const friendIds = await getFriendIds(userId)
      existingMatches = existingMatches.filter(match => friendIds.includes(match.userId))
    }

    const scoredMatches = existingMatches
      .map(match => ({
        match,
        score: scoreMatchCriteria(criteria, parseStoredCriteria(match.personalityTags))
      }))
      .sort((a, b) => b.score - a.score)

    const bestMatch = scoredMatches[0]?.match || null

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
          gameId: game.id,
          expiresAt: await getMatchExpiresAt(prisma, 'matchedGame')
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
        provinceCode,
        cityCode,
        districtCode,
        gender,
        gameType,
        skillLevel,
        personalityTags: hasAnyCriteria(criteria) ? JSON.stringify(criteria) : null,
        expiresAt: await getMatchExpiresAt(prisma, 'pending')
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
    await cancelExpiredMatches(prisma)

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
    await cancelExpiredMatches(prisma)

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
      ...parseStoredCriteria(pendingMatch.personalityTags),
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

export interface MatchCriteria {
  quickMode?: string
  personalityTags: string[]
  playStyleTags: string[]
  activeTimeTags: string[]
  preferredGameTypes: string[]
  lifestyleTags: string[]
}

export interface PendingMatchSnapshot {
  id?: string
  matchType: string
  gameType?: string | null
  provinceCode?: string | null
  cityCode?: string | null
  districtCode?: string | null
  gender?: string | null
  skillLevel?: string | null
  personalityTags?: string | null
}

export interface RandomMatchInput {
  gameType?: unknown
  provinceCode?: unknown
  cityCode?: unknown
  districtCode?: unknown
}

export interface ConditionMatchInput extends RandomMatchInput {
  gender?: unknown
  skillLevel?: unknown
  criteria: MatchCriteria
}

async function getActiveUserPendingMatches(userId: string) {
  return prisma.matchingPool.findMany({
    where: {
      userId,
      status: 'PENDING',
      expiresAt: { gt: new Date() }
    },
    orderBy: {
      createdAt: 'desc'
    }
  })
}

async function cancelUserPendingMatches(userId: string) {
  await prisma.matchingPool.updateMany({
    where: {
      userId,
      status: 'PENDING'
    },
    data: {
      status: 'CANCELLED'
    }
  })
}

async function cancelOtherUserPendingMatches(userId: string, keepMatchId: string) {
  await prisma.matchingPool.updateMany({
    where: {
      userId,
      status: 'PENDING',
      id: { not: keepMatchId }
    },
    data: {
      status: 'CANCELLED'
    }
  })
}

export function normalizeMatchCriteria(input: any): MatchCriteria {
  return {
    quickMode: input.quickMode ? String(input.quickMode) : undefined,
    personalityTags: readList(input.personalityTags),
    playStyleTags: readList(input.playStyleTags),
    activeTimeTags: readList(input.activeTimeTags),
    preferredGameTypes: unique([
      ...readList(input.preferredGameTypes),
      ...readList(input.gameType)
    ]),
    lifestyleTags: readList(input.lifestyleTags)
  }
}

function parseStoredCriteria(value?: string | null): MatchCriteria {
  if (!value) {
    return normalizeMatchCriteria({})
  }

  try {
    const parsed = JSON.parse(value)
    if (Array.isArray(parsed)) {
      return normalizeMatchCriteria({ personalityTags: parsed })
    }
    return normalizeMatchCriteria(parsed || {})
  } catch {
    return normalizeMatchCriteria({ personalityTags: value })
  }
}

export function isSamePendingRandomMatch(match: PendingMatchSnapshot, input: RandomMatchInput) {
  return match.matchType === 'RANDOM'
    && sameNullableText(match.gameType, input.gameType)
    && sameNullableText(match.provinceCode, input.provinceCode)
    && sameNullableText(match.cityCode, input.cityCode)
    && sameNullableText(match.districtCode, input.districtCode)
}

export function isSamePendingConditionMatch(match: PendingMatchSnapshot, input: ConditionMatchInput) {
  return match.matchType === 'CONDITION'
    && sameNullableText(match.provinceCode, input.provinceCode)
    && sameNullableText(match.cityCode, input.cityCode)
    && sameNullableText(match.districtCode, input.districtCode)
    && sameNullableText(match.gender, input.gender)
    && sameNullableText(match.gameType, input.gameType)
    && sameNullableText(match.skillLevel, input.skillLevel)
    && criteriaFingerprint(parseStoredCriteria(match.personalityTags)) === criteriaFingerprint(input.criteria)
}

function hasAnyCriteria(criteria: MatchCriteria) {
  return Boolean(criteria.quickMode)
    || criteria.personalityTags.length > 0
    || criteria.playStyleTags.length > 0
    || criteria.activeTimeTags.length > 0
    || criteria.preferredGameTypes.length > 0
    || criteria.lifestyleTags.length > 0
}

function scoreMatchCriteria(current: MatchCriteria, candidate: MatchCriteria) {
  let score = 0
  if (current.quickMode && candidate.quickMode === current.quickMode) score += 8
  score += intersect(current.preferredGameTypes, candidate.preferredGameTypes).length * 5
  score += intersect(current.activeTimeTags, candidate.activeTimeTags).length * 4
  score += intersect(current.playStyleTags, candidate.playStyleTags).length * 3
  score += intersect(current.personalityTags, candidate.personalityTags).length * 3
  score += intersect(current.lifestyleTags, candidate.lifestyleTags).length * 2
  return score
}

async function getFriendIds(userId: string) {
  const contacts = await prisma.friendContact.findMany({
    where: { ownerId: userId },
    select: { targetId: true }
  })
  return contacts.map(contact => contact.targetId)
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

function criteriaFingerprint(criteria: MatchCriteria) {
  return JSON.stringify({
    quickMode: textOrNull(criteria.quickMode),
    personalityTags: canonicalList(criteria.personalityTags),
    playStyleTags: canonicalList(criteria.playStyleTags),
    activeTimeTags: canonicalList(criteria.activeTimeTags),
    preferredGameTypes: canonicalList(criteria.preferredGameTypes),
    lifestyleTags: canonicalList(criteria.lifestyleTags)
  })
}

function canonicalList(values: string[]) {
  return unique(values).sort()
}

function sameNullableText(left: unknown, right: unknown) {
  return textOrNull(left) === textOrNull(right)
}

function textOrNull(value: unknown) {
  if (value === undefined || value === null || value === '') return null
  return String(value)
}

function intersect(left: string[], right: string[]) {
  const rightSet = new Set(right)
  return left.filter(item => rightSet.has(item))
}

export default router
