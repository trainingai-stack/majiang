import { appendAudit } from '@/lib/admin-store'
import { requireAdmin } from '@/lib/auth'
import { fail, HttpError, ok, readJsonBody } from '@/lib/api'
import { deleteQuickMatchTemplate, getQuickMatchTemplate, updateQuickMatchTemplate } from '@/lib/business-db'
import { QuickMatchTemplateInput } from '@/types/business'

export const runtime = 'nodejs'

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin()
    const { id } = await context.params
    const template = await getQuickMatchTemplate(id)
    if (!template) throw new HttpError(404, 'TEMPLATE_NOT_FOUND', '模板不存在')
    return ok({ template })
  } catch (error) {
    return fail(error)
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin(['SUPER_ADMIN', 'OPS'])
    const { id } = await context.params
    const body = await readJsonBody<Record<string, unknown>>(request) as unknown as QuickMatchTemplateInput
    const template = await updateQuickMatchTemplate(id, body)
    appendAudit(admin, 'QUICK_MATCH_TEMPLATE_UPDATE', 'GameTemplate', id, `编辑快速组局模板：${template?.name || id}`)
    return ok({ template })
  } catch (error) {
    return fail(error)
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin(['SUPER_ADMIN', 'OPS'])
    const { id } = await context.params
    const template = await getQuickMatchTemplate(id)
    if (!template) throw new HttpError(404, 'TEMPLATE_NOT_FOUND', '模板不存在')
    await deleteQuickMatchTemplate(id)
    appendAudit(admin, 'QUICK_MATCH_TEMPLATE_DELETE', 'GameTemplate', id, `删除快速组局模板：${template.name}`)
    return ok({ success: true })
  } catch (error) {
    return fail(error)
  }
}
