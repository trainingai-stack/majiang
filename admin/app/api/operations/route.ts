import { getOpsConfig, saveOpsConfig } from '@/lib/admin-store'
import { requireAdmin } from '@/lib/auth'
import { fail, HttpError, ok, readJsonBody } from '@/lib/api'
import { OpsConfig } from '@/types/admin'

export async function GET() {
  try {
    await requireAdmin()
    return ok({ config: getOpsConfig() })
  } catch (error) {
    return fail(error)
  }
}

export async function PUT(request: Request) {
  try {
    const admin = await requireAdmin(['SUPER_ADMIN', 'OPS'])
    const body = await readJsonBody<Partial<OpsConfig>>(request)
    const config: OpsConfig = {
      homeNoticeTitle: String(body.homeNoticeTitle || '').trim(),
      homeNoticeBody: String(body.homeNoticeBody || '').trim(),
      squareScopeHint: String(body.squareScopeHint || '').trim(),
      defaultRecommendMode: body.defaultRecommendMode === 'nearby' ? 'nearby' : 'district',
      supportPhone: String(body.supportPhone || '').trim(),
      merchantApplyHint: String(body.merchantApplyHint || '').trim(),
      quickEntryEnabled: Boolean(body.quickEntryEnabled)
    }
    if (!config.homeNoticeTitle || !config.homeNoticeBody || !config.supportPhone) {
      throw new HttpError(422, 'INVALID_CONFIG', '公告标题、公告内容和客服电话不能为空')
    }
    return ok({ config: saveOpsConfig(config, admin) })
  } catch (error) {
    return fail(error)
  }
}

