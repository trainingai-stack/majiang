import { requireAdmin } from '@/lib/auth'
import { fail, ok, readSearchParams, toPage } from '@/lib/api'
import { listMatchingPool } from '@/lib/business-db'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  try {
    await requireAdmin()
    const searchParams = readSearchParams(request)
    const page = toPage(searchParams)
    return ok(await listMatchingPool({
      ...page,
      keyword: searchParams.get('keyword'),
      status: searchParams.get('status'),
      matchType: searchParams.get('matchType')
    }))
  } catch (error) {
    return fail(error)
  }
}
