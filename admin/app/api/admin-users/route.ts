import { createAdminUser, listAdminUsers } from '@/lib/admin-store'
import { requireAdmin } from '@/lib/auth'
import { fail, ok, readJsonBody } from '@/lib/api'
import { AdminRole } from '@/types/admin'

export async function GET() {
  try {
    await requireAdmin()
    return ok({ admins: listAdminUsers() })
  } catch (error) {
    return fail(error)
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireAdmin(['SUPER_ADMIN'])
    const body = await readJsonBody<{ email?: unknown; password?: unknown; name?: unknown; role?: unknown }>(request)
    const role = ['SUPER_ADMIN', 'OPS', 'AUDITOR'].includes(String(body.role)) ? String(body.role) as AdminRole : 'AUDITOR'
    const admin = createAdminUser({
      email: String(body.email || ''),
      password: String(body.password || ''),
      name: String(body.name || ''),
      role
    }, actor)
    return ok({ admin })
  } catch (error) {
    return fail(error)
  }
}

