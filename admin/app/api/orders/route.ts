import { requireAdmin } from '@/lib/auth'
import { fail, ok, readSearchParams, toPage } from '@/lib/api'
import { listOrders } from '@/lib/business-db'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  try {
    await requireAdmin()
    const searchParams = readSearchParams(request)
    const page = toPage(searchParams)
    return ok(await listOrders({
      ...page,
      status: searchParams.get('status'),
      keyword: searchParams.get('keyword')
    }))
  } catch (error) {
    return fail(error)
  }
}
