import { appendAudit } from '@/lib/admin-store'
import { requireAdmin } from '@/lib/auth'
import { fail, HttpError, ok, readJsonBody } from '@/lib/api'
import { deletePlatformOption, getPlatformOption, updatePlatformOption } from '@/lib/business-db'
import { PlatformOptionInput } from '@/types/business'

export const runtime = 'nodejs'

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin()
    const { id } = await context.params
    const option = await getPlatformOption(id)
    if (!option) throw new HttpError(404, 'OPTION_NOT_FOUND', '配置项不存在')
    return ok({ option })
  } catch (error) {
    return fail(error)
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin(['SUPER_ADMIN', 'OPS'])
    const { id } = await context.params
    const body = await readJsonBody<Record<string, unknown>>(request) as unknown as PlatformOptionInput
    const option = await updatePlatformOption(id, body)
    appendAudit(admin, 'PLATFORM_OPTION_UPDATE', 'PlatformOption', id, `编辑平台配置：${option?.label || id}`)
    return ok({ option })
  } catch (error) {
    return fail(error)
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin(['SUPER_ADMIN', 'OPS'])
    const { id } = await context.params
    const option = await deletePlatformOption(id)
    appendAudit(admin, 'PLATFORM_OPTION_DELETE', 'PlatformOption', id, `删除平台配置：${option.label}`)
    return ok({ success: true })
  } catch (error) {
    return fail(error)
  }
}
