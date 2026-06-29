import { cookies } from 'next/headers'
import { AdminRole } from '@/types/admin'
import { getAdminBySessionToken, sessionCookieName } from './admin-store'
import { HttpError } from './api'

export async function currentAdmin() {
  const cookieStore = await cookies()
  const token = cookieStore.get(sessionCookieName)?.value
  return getAdminBySessionToken(token)
}

export async function requireAdmin(roles?: AdminRole[]) {
  const admin = await currentAdmin()
  if (!admin) throw new HttpError(401, 'UNAUTHORIZED', '请先登录后台')
  if (roles && !roles.includes(admin.role)) {
    throw new HttpError(403, 'FORBIDDEN', '当前账号没有权限执行该操作')
  }
  return admin
}

