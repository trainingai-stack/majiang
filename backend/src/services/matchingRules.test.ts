import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getMatchDeadline, normalizeMatchRules, startMatchingExpiryJob, stopMatchingExpiryJob } from './matchingRules'

test('normalizeMatchRules applies safe defaults and clamps minute ranges', () => {
  const rules = normalizeMatchRules({
    pendingExpireMinutes: 1,
    matchedGameExpireMinutes: 999999,
    autoCancelEnabled: false
  })

  assert.equal(rules.pendingExpireMinutes, 5)
  assert.equal(rules.matchedGameExpireMinutes, 7 * 24 * 60)
  assert.equal(rules.autoCancelEnabled, false)
})

test('getMatchDeadline uses the configured rule for pending and matched games', () => {
  const now = new Date('2026-06-29T10:00:00.000Z')
  const rules = normalizeMatchRules({
    pendingExpireMinutes: 15,
    matchedGameExpireMinutes: 90
  })

  assert.equal(getMatchDeadline(rules, 'pending', now).toISOString(), '2026-06-29T10:15:00.000Z')
  assert.equal(getMatchDeadline(rules, 'matchedGame', now).toISOString(), '2026-06-29T11:30:00.000Z')
})

test('startMatchingExpiryJob runs expiration cleanup with the provided db client', async () => {
  const calls: Array<{ query: string; values: unknown[] }> = []
  const db = {
    async $queryRawUnsafe<T = unknown>(query: string, ...values: unknown[]): Promise<T> {
      calls.push({ query, values })
      if (query.includes('select `value` from `SystemConfig`')) {
        return [] as T
      }
      if (query.includes('select distinct `gameId`')) {
        return [{ gameId: 'game-1' }] as T
      }
      return [] as T
    },
    async $executeRawUnsafe(query: string, ...values: unknown[]): Promise<number> {
      calls.push({ query, values })
      return query.includes('where `status` = ? and `expiresAt` <= ?') ? 2 : 1
    }
  }

  startMatchingExpiryJob(db, { intervalMs: 60_000 })
  await new Promise(resolve => setTimeout(resolve, 0))
  stopMatchingExpiryJob()

  const matchingPoolUpdate = calls.find(call => call.query.includes('update `MatchingPool` set `status` = ?'))

  assert.ok(calls.some(call => call.query.includes('create table if not exists `SystemConfig`')))
  assert.ok(matchingPoolUpdate)
  assert.ok(matchingPoolUpdate.query.includes('typeof(`expiresAt`)'))
  assert.equal(typeof matchingPoolUpdate.values[3], 'number')
  assert.ok(calls.some(call => call.query.includes('update `Game` set `status` = ?')))
})
