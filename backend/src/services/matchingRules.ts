import prisma from '../db'

type DbLike = {
  $queryRawUnsafe<T = unknown>(query: string, ...values: unknown[]): Promise<T>
  $executeRawUnsafe(query: string, ...values: unknown[]): Promise<number>
}

export interface MatchRules {
  pendingExpireMinutes: number
  matchedGameExpireMinutes: number
  autoCancelEnabled: boolean
}

export const defaultMatchRules: MatchRules = {
  pendingExpireMinutes: 30,
  matchedGameExpireMinutes: 120,
  autoCancelEnabled: true
}

const matchRulesKey = 'matching.rules'

let schemaReady = false
let expiryTimer: NodeJS.Timeout | null = null

export function normalizeMatchRules(input: Partial<MatchRules> | null | undefined): MatchRules {
  const pendingExpireMinutes = clampMinutes(input?.pendingExpireMinutes, defaultMatchRules.pendingExpireMinutes, 5, 24 * 60)
  const matchedGameExpireMinutes = clampMinutes(input?.matchedGameExpireMinutes, defaultMatchRules.matchedGameExpireMinutes, 10, 7 * 24 * 60)

  return {
    pendingExpireMinutes,
    matchedGameExpireMinutes,
    autoCancelEnabled: input?.autoCancelEnabled ?? defaultMatchRules.autoCancelEnabled
  }
}

export function getMatchDeadline(rules: MatchRules, type: 'pending' | 'matchedGame', now = new Date()) {
  const minutes = type === 'pending' ? rules.pendingExpireMinutes : rules.matchedGameExpireMinutes
  return new Date(now.getTime() + minutes * 60 * 1000)
}

export async function getMatchRules(db: DbLike): Promise<MatchRules> {
  await ensureSystemConfigSchema(db)
  const rows = await db.$queryRawUnsafe<Array<{ value?: string | null }>>(
    'select `value` from `SystemConfig` where `configKey` = ? limit 1',
    matchRulesKey
  )

  if (!rows[0]?.value) return defaultMatchRules

  try {
    return normalizeMatchRules(JSON.parse(rows[0].value))
  } catch {
    return defaultMatchRules
  }
}

export async function getMatchExpiresAt(db: DbLike, type: 'pending' | 'matchedGame') {
  const rules = await getMatchRules(db)
  return getMatchDeadline(rules, type)
}

export async function cancelExpiredMatches(db: DbLike, now = new Date()) {
  const rules = await getMatchRules(db)
  if (!rules.autoCancelEnabled) {
    return { pendingCancelled: 0, gamesCancelled: 0 }
  }

  const nowIso = now.toISOString()
  const nowMs = now.getTime()
  const pendingCancelled = await db.$executeRawUnsafe(
    `update \`MatchingPool\` set \`status\` = ?, \`updatedAt\` = ? where \`status\` = ? and (
      (typeof(\`expiresAt\`) in ('integer', 'real') and \`expiresAt\` <= ?)
      or (typeof(\`expiresAt\`) = 'text' and \`expiresAt\` <= ?)
    )`,
    'CANCELLED',
    nowIso,
    'PENDING',
    nowMs,
    nowIso
  )

  const matchedRows = await db.$queryRawUnsafe<Array<{ gameId?: string | null }>>(
    `select distinct \`gameId\` from \`MatchingPool\` where \`status\` = ? and \`gameId\` is not null and (
      (typeof(\`expiresAt\`) in ('integer', 'real') and \`expiresAt\` <= ?)
      or (typeof(\`expiresAt\`) = 'text' and \`expiresAt\` <= ?)
    )`,
    'MATCHED',
    nowMs,
    nowIso
  )
  const gameIds = matchedRows.map(row => row.gameId).filter((id): id is string => Boolean(id))

  let gamesCancelled = 0
  if (gameIds.length > 0) {
    const placeholders = gameIds.map(() => '?').join(',')
    gamesCancelled = await db.$executeRawUnsafe(
      `update \`Game\` set \`status\` = ?, \`updatedAt\` = ? where \`id\` in (${placeholders}) and \`status\` in (?, ?)`,
      'CANCELLED',
      nowIso,
      ...gameIds,
      'PENDING',
      'WAITING'
    )
    await db.$executeRawUnsafe(
      `update \`MatchingPool\` set \`status\` = ?, \`updatedAt\` = ? where \`gameId\` in (${placeholders}) and \`status\` = ?`,
      'CANCELLED',
      nowIso,
      ...gameIds,
      'MATCHED'
    )
  }

  return { pendingCancelled, gamesCancelled }
}

export function startMatchingExpiryJob(db: DbLike = prisma, options: { intervalMs?: number; runImmediately?: boolean } = {}) {
  if (expiryTimer) return
  const intervalMs = options.intervalMs ?? 60 * 1000
  const run = () => {
    cancelExpiredMatches(db).catch(error => {
      console.error('自动取消过期匹配失败', error)
    })
  }

  if (options.runImmediately !== false) {
    run()
  }
  expiryTimer = setInterval(run, intervalMs)
  expiryTimer.unref?.()
}

export function stopMatchingExpiryJob() {
  if (!expiryTimer) return
  clearInterval(expiryTimer)
  expiryTimer = null
}

async function ensureSystemConfigSchema(db: DbLike) {
  if (schemaReady) return
  await db.$executeRawUnsafe(`
    create table if not exists \`SystemConfig\` (
      \`configKey\` varchar(120) primary key,
      \`value\` text not null,
      \`updatedAt\` varchar(40) not null
    )
  `)
  schemaReady = true
}

function clampMinutes(value: unknown, fallback: number, min: number, max: number) {
  const numberValue = Number(value)
  if (!Number.isFinite(numberValue)) return fallback
  return Math.min(max, Math.max(min, Math.round(numberValue)))
}
