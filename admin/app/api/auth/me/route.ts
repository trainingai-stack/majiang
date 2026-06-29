import { requireAdmin } from '@/lib/auth'
import { fail, ok } from '@/lib/api'

export async function GET() {
  try {
    const admin = await requireAdmin()
    return ok({ admin })
  } catch (error) {
    return fail(error)
  }
}

