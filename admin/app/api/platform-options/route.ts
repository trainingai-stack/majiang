import { appendAudit } from '@/lib/admin-store'
import { requireAdmin } from '@/lib/auth'
import { fail, ok, readJsonBody, readSearchParams } from '@/lib/api'
import { createPlatformOption, getPlatformOptionCategories, listPlatformOptions } from '@/lib/business-db'
import { PlatformOptionInput } from '@/types/business'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  try {
    await requireAdmin()
    const searchParams = readSearchParams(request)
    const category = searchParams.get('category')
    return ok({
      categories: getPlatformOptionCategories(),
      options: await listPlatformOptions(category)
    })
  } catch (error) {
    return fail(error)
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin(['SUPER_ADMIN', 'OPS'])
    const body = await readJsonBody<Record<string, unknown>>(request) as unknown as PlatformOptionInput
    const option = await createPlatformOption(body)
    appendAudit(admin, 'PLATFORM_OPTION_CREATE', 'PlatformOption', option?.id, `创建平台配置：${option?.label || body.label}`)
    return ok({ option })
  } catch (error) {
    return fail(error)
  }
}
