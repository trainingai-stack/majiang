import { Router, Response } from 'express'
import { body, param, query, validationResult } from 'express-validator'
import prisma from '../db'
import { authMiddleware, AuthRequest } from '../middleware/auth'

const router = Router()

router.get(
  '/feed',
  authMiddleware,
  query('scope').optional().isIn(['public', 'friends', 'mine']),
  async (req: AuthRequest, res: Response) => {
    try {
      const scope = String(req.query.scope || 'public')
      const limit = clampNumber(Number(req.query.limit || 20), 1, 50)
      const page = Math.max(Number(req.query.page || 1), 1)
      const friendIds = scope === 'friends' ? await getPlayedTogetherUserIds(req.userId!) : []

      const where = buildPostWhere(req.userId!, scope, friendIds)
      const [posts, total] = await Promise.all([
        prisma.userPost.findMany({
          where,
          include: postInclude(req.userId!),
          orderBy: { createdAt: 'desc' },
          skip: (page - 1) * limit,
          take: limit,
        }),
        prisma.userPost.count({ where }),
      ])

      res.json({
        posts: posts.map(post => formatPost(post)),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      })
    } catch (error) {
      console.error(error)
      res.status(500).json({ error: '获取动态失败' })
    }
  },
)

router.post(
  '/',
  authMiddleware,
  body('content').optional().isString().isLength({ max: 2000 }),
  body('images').optional().isArray({ max: 9 }),
  body('visibility').optional().isIn(['PUBLIC', 'FRIENDS', 'PRIVATE']),
  body('gameId').optional().isString(),
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() })
      }

      const content = String(req.body.content || '').trim()
      const images = Array.isArray(req.body.images) ? req.body.images.filter(Boolean).slice(0, 9) : []
      const gameId = req.body.gameId ? String(req.body.gameId) : undefined
      if (!content && images.length === 0 && !gameId) {
        return res.status(400).json({ error: '动态内容不能为空' })
      }

      const game = gameId
        ? await prisma.game.findFirst({
          where: {
            id: gameId,
            participants: {
              some: { userId: req.userId },
            },
          },
          include: {
            participants: {
              include: {
                user: {
                  select: { id: true, nickname: true, avatar: true },
                },
              },
              orderBy: { score: 'desc' },
            },
          },
        })
        : null

      if (gameId && !game) {
        return res.status(404).json({ error: '可分享的战绩不存在' })
      }

      const post = await prisma.userPost.create({
        data: {
          authorId: req.userId!,
          content: content || buildGameShareText(game),
          images: JSON.stringify(images),
          visibility: req.body.visibility || 'PUBLIC',
          gameId: game?.id,
          scoreSummary: game ? JSON.stringify(buildScoreSummary(game)) : null,
        },
        include: postInclude(req.userId!),
      })

      res.status(201).json(formatPost(post))
    } catch (error) {
      console.error(error)
      res.status(500).json({ error: '发布动态失败' })
    }
  },
)

router.post(
  '/:id/like',
  authMiddleware,
  param('id').isString(),
  async (req: AuthRequest, res: Response) => {
    try {
      const post = await getVisiblePost(req.params.id, req.userId!)
      if (!post) {
        return res.status(404).json({ error: '动态不存在' })
      }

      await prisma.userPostLike.upsert({
        where: { postId_userId: { postId: req.params.id, userId: req.userId! } },
        update: {},
        create: { postId: req.params.id, userId: req.userId! },
      })

      const updated = await prisma.userPost.findUnique({
        where: { id: req.params.id },
        include: postInclude(req.userId!),
      })

      res.json(formatPost(updated))
    } catch (error) {
      console.error(error)
      res.status(500).json({ error: '点赞失败' })
    }
  },
)

router.delete('/:id/like', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    await prisma.userPostLike.deleteMany({
      where: { postId: req.params.id, userId: req.userId },
    })

    const post = await prisma.userPost.findUnique({
      where: { id: req.params.id },
      include: postInclude(req.userId!),
    })

    res.json(formatPost(post))
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '取消点赞失败' })
  }
})

router.get('/:id/comments', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const post = await getVisiblePost(req.params.id, req.userId!)
    if (!post) {
      return res.status(404).json({ error: '动态不存在' })
    }

    const comments = await prisma.userPostComment.findMany({
      where: { postId: req.params.id },
      include: {
        user: {
          select: { id: true, nickname: true, avatar: true },
        },
      },
      orderBy: { createdAt: 'asc' },
      take: 100,
    })

    res.json({ comments })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取评论失败' })
  }
})

router.post(
  '/:id/comments',
  authMiddleware,
  body('content').isString().trim().isLength({ min: 1, max: 500 }),
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() })
      }

      const post = await getVisiblePost(req.params.id, req.userId!)
      if (!post) {
        return res.status(404).json({ error: '动态不存在' })
      }

      const comment = await prisma.userPostComment.create({
        data: {
          postId: req.params.id,
          userId: req.userId!,
          content: String(req.body.content).trim(),
        },
        include: {
          user: {
            select: { id: true, nickname: true, avatar: true },
          },
        },
      })

      res.status(201).json(comment)
    } catch (error) {
      console.error(error)
      res.status(500).json({ error: '发表评论失败' })
    }
  },
)

export default router

function postInclude(userId: string) {
  return {
    author: {
      select: { id: true, nickname: true, avatar: true, creditScore: true, isVerified: true },
    },
    game: {
      select: { id: true, title: true, gameType: true, status: true, scheduledTime: true },
    },
    likes: {
      where: { userId },
      select: { id: true },
    },
    comments: {
      include: {
        user: {
          select: { id: true, nickname: true, avatar: true },
        },
      },
      orderBy: { createdAt: 'desc' as const },
      take: 3,
    },
    _count: {
      select: { likes: true, comments: true },
    },
  }
}

function buildPostWhere(userId: string, scope: string, friendIds: string[]) {
  if (scope === 'mine') {
    return { authorId: userId }
  }

  if (scope === 'friends') {
    return {
      OR: [
        { authorId: userId },
        { visibility: 'PUBLIC', authorId: { in: friendIds } },
        { visibility: 'FRIENDS', authorId: { in: friendIds } },
      ],
    }
  }

  return {
    OR: [
      { visibility: 'PUBLIC' },
      { authorId: userId },
    ],
  }
}

async function getPlayedTogetherUserIds(userId: string): Promise<string[]> {
  const games = await prisma.gameParticipant.findMany({
    where: {
      userId,
      game: {
        status: { in: ['ONGOING', 'FINISHED'] },
      },
    },
    select: { gameId: true },
    take: 100,
  })
  const gameIds = games.map(item => item.gameId)
  if (gameIds.length === 0) {
    return []
  }

  const participants = await prisma.gameParticipant.findMany({
    where: {
      gameId: { in: gameIds },
      userId: { not: userId },
    },
    distinct: ['userId'],
    select: { userId: true },
    take: 200,
  })

  return participants.map(item => item.userId)
}

async function getVisiblePost(postId: string, userId: string) {
  const post = await prisma.userPost.findUnique({ where: { id: postId } })
  if (!post) return null
  if (post.authorId === userId || post.visibility === 'PUBLIC') return post
  if (post.visibility === 'PRIVATE') return null

  const friendIds = await getPlayedTogetherUserIds(userId)
  return friendIds.includes(post.authorId) ? post : null
}

function formatPost(post: any) {
  if (!post) return null
  return {
    ...post,
    images: parseJsonArray(post.images),
    scoreSummary: parseJson(post.scoreSummary),
    isLiked: Array.isArray(post.likes) && post.likes.length > 0,
    likeCount: post._count?.likes || 0,
    commentCount: post._count?.comments || 0,
    comments: Array.isArray(post.comments) ? [...post.comments].reverse() : [],
    likes: undefined,
    _count: undefined,
  }
}

function buildGameShareText(game: any): string {
  if (!game) return ''
  const winner = game.participants?.find((participant: any) => participant.isWinner)
  return winner ? `分享战绩：${game.title}，${winner.user?.nickname || '赢家'} 胜出` : `分享战绩：${game.title}`
}

function buildScoreSummary(game: any) {
  return {
    title: game.title,
    gameType: game.gameType,
    status: game.status,
    scheduledTime: game.scheduledTime,
    players: (game.participants || []).map((participant: any) => ({
      userId: participant.userId,
      nickname: participant.user?.nickname || '',
      avatar: participant.user?.avatar || '',
      score: participant.score,
      isWinner: participant.isWinner,
    })),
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

function parseJson(value?: string | null) {
  if (!value) return null
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(Math.max(value, min), max)
}
