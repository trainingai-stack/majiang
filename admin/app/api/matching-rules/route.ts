import { appendAudit } from '@/lib/admin-store'
import { requireAdmin } from '@/lib/auth'
import { fail, ok, readJsonBody } from '@/lib/api'
import { getMatchRules, saveMatchRules } from '@/lib/business-db'
import { MatchRules } from '@/types/business'

export const runtime = 'nodejs'

export async function GET() {
  try {
    await requireAdmin()
    return ok({ rules: await getMatchRules() })
  } catch (error) {
    return fail(error)
  }
}

export async function PUT(request: Request) {
  try {
    const admin = await requireAdmin(['SUPER_ADMIN', 'OPS'])
    const body = await readJsonBody<Record<string, unknown>>(request) as Partial<MatchRules>
    const rules = await saveMatchRules(body)
    appendAudit(admin, 'MATCH_RULES_UPDATE', 'SystemConfig', 'matching.rules', '更新匹配过期与自动取消规则')
    return ok({ rules })
  } catch (error) {
    return fail(error)
  }
}
