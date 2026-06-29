import { appendAudit } from '@/lib/admin-store'
import { requireAdmin } from '@/lib/auth'
import { fail, ok } from '@/lib/api'
import { cancelMatchingPool } from '@/lib/business-db'

export const runtime = 'nodejs'

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin(['SUPER_ADMIN', 'OPS'])
    const { id } = await context.params
    const match = await cancelMatchingPool(id)
    appendAudit(admin, 'MATCH_CANCEL', 'MatchingPool', id, `后台取消匹配记录：${id}`)
    return ok({ match })
  } catch (error) {
    return fail(error)
  }
}
