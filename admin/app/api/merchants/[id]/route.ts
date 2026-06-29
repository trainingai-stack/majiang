import { appendAudit } from '@/lib/admin-store'
import { requireAdmin } from '@/lib/auth'
import { fail, HttpError, ok, readJsonBody } from '@/lib/api'
import { deleteMerchant, getMerchantDetail, updateMerchant } from '@/lib/business-db'
import { MerchantInput } from '@/types/business'

export const runtime = 'nodejs'

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin()
    const { id } = await context.params
    const detail = await getMerchantDetail(id)
    if (!detail) throw new HttpError(404, 'MERCHANT_NOT_FOUND', '商家不存在')
    return ok(detail)
  } catch (error) {
    return fail(error)
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin(['SUPER_ADMIN', 'OPS'])
    const { id } = await context.params
    const body = await readJsonBody<Record<string, unknown>>(request) as unknown as MerchantInput
    const merchant = await updateMerchant(id, body)
    appendAudit(admin, 'MERCHANT_UPDATE', 'Merchant', id, `编辑商家：${merchant?.name || id}`)
    return ok({ merchant })
  } catch (error) {
    return fail(error)
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin(['SUPER_ADMIN', 'OPS'])
    const { id } = await context.params
    const detail = await getMerchantDetail(id)
    if (!detail) throw new HttpError(404, 'MERCHANT_NOT_FOUND', '商家不存在')
    await deleteMerchant(id)
    appendAudit(admin, 'MERCHANT_DELETE', 'Merchant', id, `删除商家：${detail.merchant.name}`)
    return ok({ success: true })
  } catch (error) {
    return fail(error)
  }
}
