import { appendAudit } from '@/lib/admin-store'
import { requireAdmin } from '@/lib/auth'
import { fail, ok, readJsonBody, readSearchParams, toPage } from '@/lib/api'
import { createMerchant, listMerchants } from '@/lib/business-db'
import { MerchantInput } from '@/types/business'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  try {
    await requireAdmin()
    const searchParams = readSearchParams(request)
    const page = toPage(searchParams)
    return ok(await listMerchants({
      ...page,
      status: searchParams.get('status'),
      keyword: searchParams.get('keyword')
    }))
  } catch (error) {
    return fail(error)
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin(['SUPER_ADMIN', 'OPS'])
    const body = await readJsonBody<Record<string, unknown>>(request) as unknown as MerchantInput
    const merchant = await createMerchant(body)
    appendAudit(admin, 'MERCHANT_CREATE', 'Merchant', merchant?.id, `创建商家：${merchant?.name || body.name}`)
    return ok({ merchant })
  } catch (error) {
    return fail(error)
  }
}
