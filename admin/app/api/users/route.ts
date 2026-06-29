import { requireAdmin } from '@/lib/auth'
import { fail, ok, readSearchParams, toPage } from '@/lib/api'
import { listUsers } from '@/lib/business-db'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  try {
    await requireAdmin()
    const searchParams = readSearchParams(request)
    const page = toPage(searchParams)
    return ok(await listUsers({
      ...page,
      keyword: searchParams.get('keyword'),
      verified: searchParams.get('verified')
    }))
  } catch (error) {
    return fail(error)
  }
}
