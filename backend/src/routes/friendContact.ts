import { Router, Response } from 'express'
import prisma from '../db'
import { authMiddleware, AuthRequest } from '../middleware/auth'

const router = Router()

const friendUserSelect = {
  id: true,
  nickname: true,
  avatar: true,
  phone: true,
  region: true,
  gamePreference: true,
  skillLevel: true,
  creditScore: true,
  isVerified: true,
  playStyleTags: true,
  activeTimeTags: true,
  preferredGameTypes: true,
}

router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { groupName, tag, keyword } = req.query
    const contacts = await prisma.friendContact.findMany({
      where: {
        ownerId: req.userId!,
        groupName: groupName ? String(groupName) : undefined,
      },
      include: {
        target: { select: friendUserSelect },
      },
      orderBy: [{ updatedAt: 'desc' }],
    })

    const normalized = contacts
      .map(normalizeContact)
      .filter(contact => {
        if (tag && !contact.tags.includes(String(tag))) return false
        if (keyword) {
          const text = `${contact.remark || ''} ${contact.target?.nickname || ''} ${contact.groupName || ''}`
          return text.includes(String(keyword))
        }
        return true
      })

    res.json({ contacts: normalized })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取好友联系人失败' })
  }
})

router.get('/groups', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const contacts = await prisma.friendContact.findMany({
      where: { ownerId: req.userId! },
      select: { groupName: true, tags: true },
    })
    const groups = [...new Set(contacts.map(item => item.groupName).filter(Boolean))]
    const tags = [...new Set(contacts.flatMap(item => parseJsonArray(item.tags)))]
    res.json({ groups, tags })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取好友分组失败' })
  }
})

router.get('/requests', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const direction = String(req.query.direction || 'incoming')
    const status = String(req.query.status || 'PENDING')
    const where = direction === 'outgoing'
      ? { requesterId: req.userId!, status }
      : direction === 'all'
        ? {
          status,
          OR: [
            { requesterId: req.userId! },
            { targetId: req.userId! },
          ],
        }
        : { targetId: req.userId!, status }

    const requests = await prisma.friendRequest.findMany({
      where,
      include: {
        requester: { select: friendUserSelect },
        target: { select: friendUserSelect },
      },
      orderBy: [{ updatedAt: 'desc' }],
    })

    res.json({ requests: requests.map(normalizeFriendRequest) })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取好友申请失败' })
  }
})

router.post('/requests', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const targetId = cleanText(req.body.targetId, 80)
    if (!targetId) {
      return res.status(400).json({ error: '请选择要添加的麻友' })
    }
    if (targetId === req.userId) {
      return res.status(400).json({ error: '不能申请添加自己' })
    }

    const [target, existingContact, pendingRequest] = await Promise.all([
      prisma.user.findUnique({ where: { id: targetId }, select: { id: true } }),
      prisma.friendContact.findUnique({
        where: { ownerId_targetId: { ownerId: req.userId!, targetId } },
        select: { id: true },
      }),
      prisma.friendRequest.findFirst({
        where: { requesterId: req.userId!, targetId, status: 'PENDING' },
        include: {
          requester: { select: friendUserSelect },
          target: { select: friendUserSelect },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ])

    if (!target) {
      return res.status(404).json({ error: '用户不存在' })
    }
    if (existingContact) {
      return res.status(409).json({ error: '你们已经是好友' })
    }
    if (pendingRequest) {
      return res.json(normalizeFriendRequest(pendingRequest))
    }

    const rejectedRequest = await prisma.friendRequest.findFirst({
      where: { requesterId: req.userId!, targetId, status: 'REJECTED' },
      orderBy: { updatedAt: 'desc' },
    })
    if (rejectedRequest) {
      return res.status(429).json({ error: '对方已拒绝，成为好友前不能继续发送申请消息' })
    }

    const request = await prisma.friendRequest.create({
      data: {
        requesterId: req.userId!,
        targetId,
        message: cleanText(req.body.message, 200),
        status: 'PENDING',
      },
      include: {
        requester: { select: friendUserSelect },
        target: { select: friendUserSelect },
      },
    })

    res.status(201).json(normalizeFriendRequest(request))
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '发送好友申请失败' })
  }
})

router.post('/requests/:requestId/respond', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const action = req.body.action === 'accept' ? 'accept' : req.body.action === 'reject' ? 'reject' : ''
    if (!action) {
      return res.status(400).json({ error: '请选择同意或拒绝' })
    }

    const request = await prisma.friendRequest.findUnique({
      where: { id: req.params.requestId },
      include: {
        requester: { select: friendUserSelect },
        target: { select: friendUserSelect },
      },
    })
    if (!request) {
      return res.status(404).json({ error: '好友申请不存在' })
    }
    if (request.targetId !== req.userId) {
      return res.status(403).json({ error: '只能处理发给你的好友申请' })
    }
    if (request.status !== 'PENDING') {
      return res.json(normalizeFriendRequest(request))
    }

    const status = action === 'accept' ? 'APPROVED' : 'REJECTED'
    const updated = await prisma.$transaction(async tx => {
      const nextRequest = await tx.friendRequest.update({
        where: { id: request.id },
        data: { status, respondedAt: new Date() },
        include: {
          requester: { select: friendUserSelect },
          target: { select: friendUserSelect },
        },
      })

      if (action === 'accept') {
        await upsertFriendPair(tx, request.requesterId, request.targetId)
      }

      return nextRequest
    })

    res.json(normalizeFriendRequest(updated))
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '处理好友申请失败' })
  }
})

router.put('/:targetId', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { targetId } = req.params
    if (targetId === req.userId) {
      return res.status(400).json({ error: '不能把自己加入好友管理' })
    }

    const target = await prisma.user.findUnique({ where: { id: targetId }, select: { id: true } })
    if (!target) {
      return res.status(404).json({ error: '用户不存在' })
    }

    const existing = await prisma.friendContact.findUnique({
      where: {
        ownerId_targetId: {
          ownerId: req.userId!,
          targetId,
        },
      },
      select: { id: true },
    })
    if (!existing) {
      return res.status(403).json({ error: '请先发送好友申请，等待对方同意' })
    }

    const contact = await prisma.friendContact.update({
      where: {
        ownerId_targetId: {
          ownerId: req.userId!,
          targetId,
        },
      },
      data: {
        remark: cleanText(req.body.remark, 40),
        groupName: cleanText(req.body.groupName, 30),
        tags: stringifyList(req.body.tags),
        source: req.body.source || 'manual',
      },
      include: {
        target: { select: friendUserSelect },
      },
    })

    res.json(normalizeContact(contact))
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '保存好友资料失败' })
  }
})

router.delete('/:targetId', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    await prisma.friendContact.deleteMany({
      where: { ownerId: req.userId!, targetId: req.params.targetId },
    })
    res.json({ message: '已移除好友资料' })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '移除好友资料失败' })
  }
})

function normalizeFriendRequest(request: any) {
  return {
    ...request,
    requester: normalizeFriendUser(request.requester),
    target: normalizeFriendUser(request.target),
  }
}

function normalizeContact(contact: any) {
  return {
    ...contact,
    tags: parseJsonArray(contact.tags),
    target: normalizeFriendUser(contact.target),
  }
}

function normalizeFriendUser(user: any) {
  return user
    ? {
      ...user,
      playStyleTags: parseJsonArray(user.playStyleTags),
      activeTimeTags: parseJsonArray(user.activeTimeTags),
      preferredGameTypes: parseJsonArray(user.preferredGameTypes),
    }
    : null
}

async function upsertFriendPair(tx: any, requesterId: string, targetId: string) {
  await tx.friendContact.upsert({
    where: { ownerId_targetId: { ownerId: requesterId, targetId } },
    create: { ownerId: requesterId, targetId, groupName: '好友', source: 'friend-request' },
    update: { source: 'friend-request' },
  })
  await tx.friendContact.upsert({
    where: { ownerId_targetId: { ownerId: targetId, targetId: requesterId } },
    create: { ownerId: targetId, targetId: requesterId, groupName: '好友', source: 'friend-request' },
    update: { source: 'friend-request' },
  })
}

function stringifyList(value: unknown): string | null {
  if (!Array.isArray(value)) return null
  const list = [...new Set(value.map(item => String(item).trim()).filter(Boolean))].slice(0, 12)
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

function cleanText(value: unknown, maxLength: number): string | null {
  if (value === undefined || value === null) return null
  const text = String(value).trim()
  return text ? text.slice(0, maxLength) : null
}

export default router
