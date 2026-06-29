import { updateAdminStatus } from '@/lib/admin-store'
import { requireAdmin } from '@/lib/auth'
import { fail, ok, readJsonBody } from '@/lib/api'
import { AdminStatus } from '@/types/admin'

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const actor = await requireAdmin(['SUPER_ADMIN'])
    const { id } = await context.params
    const body = await readJsonBody<{ status?: unknown }>(request)
    const status: AdminStatus = body.status === 'DISABLED' ? 'DISABLED' : 'ACTIVE'
    return ok({ admin: updateAdminStatus(id, status, actor) })
  } catch (error) {
    return fail(error)
  }
}

