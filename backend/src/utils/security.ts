import prisma from '../db'

type SecuritySeverity = 'INFO' | 'NOTICE' | 'WARNING' | 'HIGH'

interface LogGameSecurityEventInput {
  gameId: string
  userId?: string | null
  eventType: string
  severity?: SecuritySeverity
  title: string
  detail?: string
  metadata?: Record<string, unknown>
}

const publicSecurityUserSelect = {
  id: true,
  nickname: true,
  avatar: true
}

export async function logGameSecurityEvent(input: LogGameSecurityEventInput) {
  try {
    await prisma.gameSecurityEvent.create({
      data: {
        gameId: input.gameId,
        userId: input.userId || null,
        eventType: input.eventType,
        severity: input.severity || 'INFO',
        title: input.title,
        detail: input.detail || null,
        metadata: input.metadata ? JSON.stringify(input.metadata) : null
      }
    })
  } catch (error) {
    console.error('记录防作弊事件失败', error)
  }
}

export async function getGameSecuritySummary(gameId: string) {
  const [totalEvents, warningEvents, recentEvents] = await Promise.all([
    prisma.gameSecurityEvent.count({ where: { gameId } }),
    prisma.gameSecurityEvent.count({
      where: {
        gameId,
        severity: { in: ['WARNING', 'HIGH'] }
      }
    }),
    prisma.gameSecurityEvent.findMany({
      where: { gameId },
      include: {
        user: { select: publicSecurityUserSelect }
      },
      orderBy: { createdAt: 'desc' },
      take: 12
    })
  ])

  const riskLevel = recentEvents.some(event => event.severity === 'HIGH')
    ? 'HIGH'
    : warningEvents > 0
      ? 'WARNING'
      : 'NORMAL'

  return {
    enabled: true,
    statusText: '防作弊已开启',
    riskLevel,
    totalEvents,
    warningEvents,
    summary: totalEvents > 0
      ? `已记录 ${totalEvents} 条关键操作`
      : '正在记录关键操作',
    alerts: recentEvents
      .filter(event => event.severity === 'WARNING' || event.severity === 'HIGH')
      .slice(0, 3)
      .map(event => ({
        id: event.id,
        severity: event.severity,
        title: event.title,
        detail: event.detail,
        createdAt: event.createdAt,
        user: event.user
      })),
    recentEvents: recentEvents.map(event => ({
      id: event.id,
      gameId: event.gameId,
      userId: event.userId,
      eventType: event.eventType,
      severity: event.severity,
      title: event.title,
      detail: event.detail,
      createdAt: event.createdAt,
      user: event.user
    }))
  }
}
