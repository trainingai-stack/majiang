import { appendAudit } from '@/lib/admin-store'
import { requireAdmin } from '@/lib/auth'
import { fail, ok } from '@/lib/api'
import { expireMatchingPoolNow } from '@/lib/business-db'

export const runtime = 'nodejs'

export async function POST() {
  try {
    const admin = await requireAdmin(['SUPER_ADMIN', 'OPS'])
    const result = await expireMatchingPoolNow()
    appendAudit(admin, 'MATCH_EXPIRE_RUN', 'MatchingPool', 'expired', `手动清理过期匹配：等待${result.pendingCancelled}条，组局${result.gamesCancelled}个`)
    return ok(result)
  } catch (error) {
    return fail(error)
  }
}
