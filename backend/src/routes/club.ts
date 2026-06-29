import { Router, Response } from 'express'
import prisma from '../db'
import { authMiddleware, AuthRequest } from '../middleware/auth'
import { CREDIT_LIMITS, ensureCreditAllowed } from '../utils/credit'
import { logGameSecurityEvent } from '../utils/security'

const router = Router()

router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { city, keyword, mine } = req.query
    const where: any = { status: 'ACTIVE' }
    if (city) where.city = String(city)
    if (mine === 'true') {
      where.members = { some: { userId: req.userId!, status: 'ACTIVE' } }
    }
    if (keyword) {
      where.OR = [
        { name: { contains: String(keyword) } },
        { description: { contains: String(keyword) } },
        { city: { contains: String(keyword) } },
      ]
    }

    const clubs = await prisma.club.findMany({
      where,
      include: clubInclude(req.userId!),
      orderBy: { updatedAt: 'desc' },
      take: Math.min(Number(req.query.limit || 30), 50),
    })

    res.json({ clubs: clubs.map(club => normalizeClub(club, req.userId!)) })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取俱乐部失败' })
  }
})

router.post('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const name = cleanText(req.body.name, 40)
    if (!name) {
      return res.status(400).json({ error: '俱乐部名称不能为空' })
    }

    const club = await prisma.club.create({
      data: {
        ownerId: req.userId!,
        name,
        city: cleanText(req.body.city, 40),
        description: cleanText(req.body.description, 300),
        gameTypes: stringifyList(req.body.gameTypes),
        defaultRule: req.body.defaultRule ? JSON.stringify(req.body.defaultRule) : null,
        announcement: cleanText(req.body.announcement, 300),
        memberLimit: clampNumber(Number(req.body.memberLimit || 100), 4, 500),
        members: {
          create: {
            userId: req.userId!,
            role: 'OWNER',
            status: 'ACTIVE',
          },
        },
      },
      include: clubInclude(req.userId!),
    })

    res.status(201).json(normalizeClub(club, req.userId!))
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '创建俱乐部失败' })
  }
})

router.get('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const club = await prisma.club.findUnique({
      where: { id: req.params.id },
      include: clubInclude(req.userId!, true),
    })
    if (!club || club.status !== 'ACTIVE') {
      return res.status(404).json({ error: '俱乐部不存在' })
    }
    res.json(normalizeClub(club, req.userId!, true))
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取俱乐部详情失败' })
  }
})

router.put('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const permission = await getClubPermission(req.params.id, req.userId!)
    if (!permission?.canManage) {
      return res.status(403).json({ error: '只有群主或管理员可以修改俱乐部' })
    }

    const nextName = req.body.name ? cleanText(req.body.name, 40) : undefined
    const club = await prisma.club.update({
      where: { id: req.params.id },
      data: {
        name: nextName || undefined,
        city: req.body.city !== undefined ? cleanText(req.body.city, 40) : undefined,
        description: req.body.description !== undefined ? cleanText(req.body.description, 300) : undefined,
        gameTypes: req.body.gameTypes !== undefined ? stringifyList(req.body.gameTypes) : undefined,
        defaultRule: req.body.defaultRule !== undefined ? JSON.stringify(req.body.defaultRule) : undefined,
        announcement: req.body.announcement !== undefined ? cleanText(req.body.announcement, 300) : undefined,
        memberLimit: req.body.memberLimit ? clampNumber(Number(req.body.memberLimit), 4, 500) : undefined,
      },
      include: clubInclude(req.userId!, true),
    })

    res.json(normalizeClub(club, req.userId!, true))
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '更新俱乐部失败' })
  }
})

router.post('/:id/join', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const club = await prisma.club.findUnique({
      where: { id: req.params.id },
      include: { members: { where: { status: 'ACTIVE' } } },
    })
    if (!club || club.status !== 'ACTIVE') {
      return res.status(404).json({ error: '俱乐部不存在' })
    }
    if (club.members.length >= club.memberLimit) {
      return res.status(400).json({ error: '俱乐部人数已满' })
    }

    const member = await prisma.clubMember.upsert({
      where: { clubId_userId: { clubId: club.id, userId: req.userId! } },
      create: {
        clubId: club.id,
        userId: req.userId!,
        role: club.ownerId === req.userId ? 'OWNER' : 'MEMBER',
        status: 'ACTIVE',
        nickname: cleanText(req.body.nickname, 30),
      },
      update: {
        status: 'ACTIVE',
        nickname: req.body.nickname !== undefined ? cleanText(req.body.nickname, 30) : undefined,
      },
      include: memberInclude,
    })

    res.json(normalizeMember(member))
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '加入俱乐部失败' })
  }
})

router.delete('/:id/leave', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const club = await prisma.club.findUnique({ where: { id: req.params.id } })
    if (!club) {
      return res.status(404).json({ error: '俱乐部不存在' })
    }
    if (club.ownerId === req.userId) {
      return res.status(400).json({ error: '群主不能直接退出，请先转让或解散俱乐部' })
    }

    await prisma.clubMember.updateMany({
      where: { clubId: club.id, userId: req.userId! },
      data: { status: 'LEFT' },
    })
    res.json({ message: '已退出俱乐部' })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '退出俱乐部失败' })
  }
})

router.get('/:id/members', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const member = await prisma.clubMember.findUnique({
      where: { clubId_userId: { clubId: req.params.id, userId: req.userId! } },
    })
    if (!member || member.status !== 'ACTIVE') {
      return res.status(403).json({ error: '加入俱乐部后才能查看成员' })
    }

    const members = await prisma.clubMember.findMany({
      where: { clubId: req.params.id, status: 'ACTIVE' },
      include: memberInclude,
      orderBy: [{ role: 'desc' }, { joinedAt: 'asc' }],
    })
    res.json({ members: members.map(normalizeMember) })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取俱乐部成员失败' })
  }
})

router.post('/:id/announcements', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const permission = await getClubPermission(req.params.id, req.userId!)
    if (!permission?.canManage) {
      return res.status(403).json({ error: '只有群主或管理员可以发布公告' })
    }
    const title = cleanText(req.body.title, 60)
    const content = cleanText(req.body.content, 1000)
    if (!title || !content) {
      return res.status(400).json({ error: '公告标题和内容不能为空' })
    }

    const announcement = await prisma.clubAnnouncement.create({
      data: {
        clubId: req.params.id,
        authorId: req.userId!,
        title,
        content,
      },
      include: {
        author: { select: { id: true, nickname: true, avatar: true } },
      },
    })
    await prisma.club.update({
      where: { id: req.params.id },
      data: { announcement: content },
    })
    res.status(201).json(announcement)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '发布公告失败' })
  }
})

router.post('/:id/games', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const member = await prisma.clubMember.findUnique({
      where: { clubId_userId: { clubId: req.params.id, userId: req.userId! } },
      include: { club: true },
    })
    if (!member || member.status !== 'ACTIVE' || member.club.status !== 'ACTIVE') {
      return res.status(403).json({ error: '加入俱乐部后才能发起群内组局' })
    }
    const creditCheck = await ensureCreditAllowed(
      req.userId!,
      CREDIT_LIMITS.MIN_CREATE_GAME,
      '信用分过低，暂时不能发起组局',
    )
    if (!creditCheck.allowed) {
      return res.status(403).json(creditCheck)
    }

    const rule = parseJson(member.club.defaultRule) || {}
    const title = cleanText(req.body.title, 60) || `${member.club.name} 固定局`
    const scheduledTime = req.body.scheduledTime
      ? new Date(req.body.scheduledTime)
      : new Date(Date.now() + 2 * 60 * 60 * 1000)

    const game = await prisma.game.create({
      data: {
        creatorId: req.userId!,
        title,
        gameType: req.body.gameType || rule.gameType || 'SICHUAN',
        maxPlayers: Number(req.body.maxPlayers || rule.maxPlayers || 4),
        currentPlayers: 1,
        location: req.body.location || member.club.city || '俱乐部约局',
        scheduledTime,
        duration: Number(req.body.duration || rule.duration || 3),
        deposit: req.body.deposit !== undefined ? Number(req.body.deposit) : rule.deposit ?? null,
        fee: req.body.fee !== undefined ? Number(req.body.fee) : rule.fee ?? null,
        isPrivate: true,
        description: req.body.description || `来自「${member.club.name}」的群内固定约局`,
        participants: {
          create: {
            userId: req.userId!,
            isCreator: true,
            isReady: true,
          },
        },
      },
      include: {
        participants: {
          include: {
            user: { select: { id: true, nickname: true, avatar: true } },
          },
        },
      },
    })

    await logGameSecurityEvent({
      gameId: game.id,
      userId: req.userId,
      eventType: 'CLUB_GAME_CREATED',
      title: '俱乐部组局创建',
      detail: `用户从俱乐部「${member.club.name}」发起固定规则组局`,
      metadata: { clubId: member.club.id },
    })

    res.status(201).json(game)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '创建俱乐部组局失败' })
  }
})

async function getClubPermission(clubId: string, userId: string) {
  const member = await prisma.clubMember.findUnique({
    where: { clubId_userId: { clubId, userId } },
    include: { club: true },
  })
  if (!member || member.status !== 'ACTIVE') return null
  return {
    member,
    canManage: ['OWNER', 'ADMIN'].includes(member.role),
  }
}

function clubInclude(userId: string, withAnnouncements = false) {
  return {
    owner: { select: { id: true, nickname: true, avatar: true, isVerified: true } },
    members: {
      where: { status: 'ACTIVE' },
      include: memberInclude,
      take: withAnnouncements ? 200 : 6,
    },
    announcements: withAnnouncements
      ? {
        include: { author: { select: { id: true, nickname: true, avatar: true } } },
        orderBy: { createdAt: 'desc' as const },
        take: 20,
      }
      : false,
    _count: { select: { members: true } },
  }
}

const memberInclude = {
  user: {
    select: {
      id: true,
      nickname: true,
      avatar: true,
      region: true,
      gamePreference: true,
      skillLevel: true,
      creditScore: true,
      isVerified: true,
    },
  },
}

function normalizeClub(club: any, currentUserId: string, withAnnouncements = false) {
  const myMember = club.members?.find((member: any) => member.userId === currentUserId)
  return {
    ...club,
    gameTypes: parseJsonArray(club.gameTypes),
    defaultRule: parseJson(club.defaultRule),
    memberCount: club._count?.members ?? club.members?.length ?? 0,
    myRole: myMember?.role || null,
    isJoined: Boolean(myMember),
    members: (club.members || []).map(normalizeMember),
    announcements: withAnnouncements ? club.announcements || [] : undefined,
  }
}

function normalizeMember(member: any) {
  return {
    ...member,
    displayName: member.nickname || member.user?.nickname || '麻友',
  }
}

function stringifyList(value: unknown): string | null {
  if (!Array.isArray(value)) return null
  const list = [...new Set(value.map(item => String(item).trim()).filter(Boolean))].slice(0, 10)
  return list.length ? JSON.stringify(list) : null
}

function parseJsonArray(value?: string | null): string[] {
  if (!value) return []
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return value.split(',').map(item => item.trim()).filter(Boolean)
  }
}

function parseJson(value?: string | null): any {
  if (!value) return null
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}

function cleanText(value: unknown, maxLength: number): string | null {
  if (value === undefined || value === null) return null
  const text = String(value).trim()
  return text ? text.slice(0, maxLength) : null
}

function clampNumber(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

export default router
