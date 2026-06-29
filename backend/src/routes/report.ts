import { Router, Response } from 'express'
import { body, validationResult } from 'express-validator'
import prisma from '../db'
import { authMiddleware, AuthRequest } from '../middleware/auth'
import { adjustCreditScore, getReportCreditDelta } from '../utils/credit'
import { logGameSecurityEvent } from '../utils/security'

const router = Router()

const reportUserSelect = {
  id: true,
  nickname: true,
  avatar: true,
  creditScore: true
}

router.post(
  '/',
  authMiddleware,
  body('targetId').isString().notEmpty(),
  body('reason').isIn(['AFK', 'ABUSE', 'CHEATING', 'HARASSMENT', 'AD', 'OTHER']),
  body('description').optional().isString().isLength({ max: 500 }),
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() })
      }

      const { targetId, reason, description, evidence, gameId } = req.body
      if (targetId === req.userId) {
        return res.status(400).json({ error: '不能举报自己' })
      }

      if (gameId) {
        const participant = await prisma.gameParticipant.findFirst({
          where: {
            gameId,
            userId: req.userId
          }
        })
        if (!participant) {
          return res.status(403).json({ error: '只有对局参与者可以举报该局用户' })
        }
      }

      const targetUser = await prisma.user.findUnique({
        where: { id: targetId },
        select: { id: true }
      })
      if (!targetUser) {
        return res.status(404).json({ error: '被举报用户不存在' })
      }

      const creditDelta = getReportCreditDelta(reason)
      const report = await prisma.userReport.create({
        data: {
          reporterId: req.userId!,
          targetId,
          gameId: gameId || null,
          reason,
          description: description || null,
          evidence: evidence ? JSON.stringify(evidence) : null,
          status: 'RESOLVED',
          creditDelta,
          handledAt: new Date()
        },
        include: {
          reporter: { select: reportUserSelect },
          target: { select: reportUserSelect }
        }
      })

      await adjustCreditScore({
        userId: targetId,
        delta: creditDelta,
        reason: reportReasonLabel(reason),
        sourceType: 'REPORT',
        sourceId: report.id
      })

      if (gameId) {
        await logGameSecurityEvent({
          gameId,
          userId: targetId,
          eventType: 'USER_REPORTED',
          severity: reason === 'CHEATING' ? 'HIGH' : 'WARNING',
          title: reportSecurityTitle(reason),
          detail: '对局内有参与者提交举报，系统已记录用于争议追溯',
          metadata: {
            reportId: report.id,
            reporterId: req.userId,
            targetId,
            reason
          }
        })
      }

      const updatedTarget = await prisma.user.findUnique({
        where: { id: targetId },
        select: reportUserSelect
      })

      res.status(201).json({
        ...report,
        target: updatedTarget || report.target
      })
    } catch (error) {
      console.error(error)
      res.status(500).json({ error: '提交举报失败' })
    }
  }
)

router.get('/my-submitted', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const reports = await prisma.userReport.findMany({
      where: { reporterId: req.userId },
      include: {
        target: { select: reportUserSelect }
      },
      orderBy: { createdAt: 'desc' },
      take: 50
    })

    res.json({ reports })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取举报记录失败' })
  }
})

router.get('/credit-records', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const records = await prisma.creditRecord.findMany({
      where: { userId: req.userId },
      orderBy: { createdAt: 'desc' },
      take: 100
    })

    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { creditScore: true }
    })

    res.json({
      creditScore: user?.creditScore || 0,
      records
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取信用记录失败' })
  }
})

function reportReasonLabel(reason: string) {
  const labels: Record<string, string> = {
    AFK: '举报扣分：挂机',
    ABUSE: '举报扣分：辱骂',
    CHEATING: '举报扣分：作弊',
    HARASSMENT: '举报扣分：骚扰',
    AD: '举报扣分：广告',
    OTHER: '举报扣分：其他'
  }

  return labels[reason] || labels.OTHER
}

function reportSecurityTitle(reason: string) {
  const labels: Record<string, string> = {
    AFK: '挂机举报',
    ABUSE: '辱骂举报',
    CHEATING: '作弊举报',
    HARASSMENT: '骚扰举报',
    AD: '广告举报',
    OTHER: '异常行为举报'
  }

  return labels[reason] || labels.OTHER
}

export default router
