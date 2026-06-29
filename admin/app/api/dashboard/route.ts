import { requireAdmin } from '@/lib/auth'
import { fail, ok } from '@/lib/api'
import { getDashboardStats, getRecentGames, getRecentOrders, listMerchants } from '@/lib/business-db'
import { listAuditLogs } from '@/lib/admin-store'

export const runtime = 'nodejs'

export async function GET() {
  try {
    await requireAdmin()
    const [stats, pendingMerchantsResult, recentOrders, recentGames] = await Promise.all([
      getDashboardStats(),
      listMerchants({ page: 1, pageSize: 6, offset: 0, status: 'PENDING' }),
      getRecentOrders(),
      getRecentGames()
    ])
    return ok({
      stats,
      pendingMerchants: pendingMerchantsResult.items,
      recentOrders,
      recentGames,
      auditLogs: listAuditLogs(8)
    })
  } catch (error) {
    return fail(error)
  }
}
