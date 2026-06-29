import prisma from '../db'

export const CREDIT_LIMITS = {
  MIN_CREATE_GAME: 60,
  MIN_JOIN_GAME: 50,
  MIN_INVITE: 60,
  MIN_CHAT: 40
}

const REPORT_DELTAS: Record<string, number> = {
  AFK: -8,
  ABUSE: -10,
  CHEATING: -20,
  HARASSMENT: -12,
  AD: -8,
  OTHER: -5
}

export function getReportCreditDelta(reason: string): number {
  return REPORT_DELTAS[reason] ?? REPORT_DELTAS.OTHER
}

export async function adjustCreditScore(input: {
  userId: string
  delta: number
  reason: string
  sourceType: string
  sourceId?: string
}) {
  const user = await prisma.user.findUnique({
    where: { id: input.userId },
    select: { creditScore: true }
  })

  if (!user) {
    throw new Error('User not found')
  }

  const scoreAfter = Math.min(150, Math.max(0, user.creditScore + input.delta))

  await prisma.user.update({
    where: { id: input.userId },
    data: { creditScore: scoreAfter }
  })

  return prisma.creditRecord.create({
    data: {
      userId: input.userId,
      delta: input.delta,
      scoreAfter,
      reason: input.reason,
      sourceType: input.sourceType,
      sourceId: input.sourceId
    }
  })
}

export async function ensureCreditAllowed(userId: string, minScore: number, message: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { creditScore: true }
  })

  if (!user || user.creditScore < minScore) {
    return {
      allowed: false,
      error: message,
      creditScore: user?.creditScore ?? 0,
      minScore
    }
  }

  return {
    allowed: true,
    creditScore: user.creditScore,
    minScore
  }
}
