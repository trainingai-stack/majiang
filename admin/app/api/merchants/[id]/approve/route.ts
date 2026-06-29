import { appendAudit } from '@/lib/admin-store'
import { requireAdmin } from '@/lib/auth'
import { fail, HttpError, ok } from '@/lib/api'
import { getMerchant, updateMerchantStatus } from '@/lib/business-db'

export const runtime = 'nodejs'

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin(['SUPER_ADMIN', 'OPS'])
    const { id } = await context.params
    const merchant = await getMerchant(id)
    if (!merchant) throw new HttpError(404, 'MERCHANT_NOT_FOUND', '商家不存在')
    await updateMerchantStatus(id, 'APPROVED')
    appendAudit(admin, 'MERCHANT_APPROVE', 'Merchant', id, `通过商家：${merchant.name}`)
    return ok({ merchant: await getMerchant(id) })
  } catch (error) {
    return fail(error)
  }
}
