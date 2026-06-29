import { appendAudit } from '@/lib/admin-store'
import { requireAdmin } from '@/lib/auth'
import { fail, ok, readJsonBody } from '@/lib/api'
import { refundOrder } from '@/lib/business-db'

export const runtime = 'nodejs'

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin(['SUPER_ADMIN', 'OPS'])
    const { id } = await context.params
    const body = await readJsonBody<{ reason?: string }>(request)
    const result = await refundOrder(id, body.reason)
    appendAudit(admin, 'ORDER_REFUND', 'Order', id, `后台发起微信退款：${result.refundNo}，金额${result.amount}`)
    return ok(result)
  } catch (error) {
    return fail(error)
  }
}
