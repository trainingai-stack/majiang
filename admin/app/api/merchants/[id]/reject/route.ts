import { appendAudit } from '@/lib/admin-store'
import { requireAdmin } from '@/lib/auth'
import { fail, HttpError, ok, readJsonBody } from '@/lib/api'
import { getMerchant, updateMerchantStatus } from '@/lib/business-db'

export const runtime = 'nodejs'

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin(['SUPER_ADMIN', 'OPS'])
    const { id } = await context.params
    const body = await readJsonBody<{ reason?: unknown }>(request)
    const reason = String(body.reason || '').trim()
    if (!reason) throw new HttpError(422, 'REASON_REQUIRED', '请填写驳回原因')

    const merchant = await getMerchant(id)
    if (!merchant) throw new HttpError(404, 'MERCHANT_NOT_FOUND', '商家不存在')
    await updateMerchantStatus(id, 'REJECTED', reason)
    appendAudit(admin, 'MERCHANT_REJECT', 'Merchant', id, `驳回商家：${merchant.name}；原因：${reason}`)
    return ok({ merchant: await getMerchant(id) })
  } catch (error) {
    return fail(error)
  }
}
