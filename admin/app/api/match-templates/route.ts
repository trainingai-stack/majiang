import { appendAudit } from '@/lib/admin-store'
import { requireAdmin } from '@/lib/auth'
import { fail, ok, readJsonBody } from '@/lib/api'
import { createQuickMatchTemplate, listQuickMatchTemplates } from '@/lib/business-db'
import { QuickMatchTemplateInput } from '@/types/business'

export const runtime = 'nodejs'

export async function GET() {
  try {
    await requireAdmin()
    return ok({ templates: await listQuickMatchTemplates() })
  } catch (error) {
    return fail(error)
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin(['SUPER_ADMIN', 'OPS'])
    const body = await readJsonBody<Record<string, unknown>>(request) as unknown as QuickMatchTemplateInput
    const template = await createQuickMatchTemplate(body)
    appendAudit(admin, 'QUICK_MATCH_TEMPLATE_CREATE', 'GameTemplate', template?.id, `创建快速组局模板：${template?.name || body.name}`)
    return ok({ template })
  } catch (error) {
    return fail(error)
  }
}
