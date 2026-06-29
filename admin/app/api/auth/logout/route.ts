import { cookies } from 'next/headers'
import { destroySession, sessionCookieName } from '@/lib/admin-store'
import { fail, ok } from '@/lib/api'

export async function POST() {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get(sessionCookieName)?.value
    destroySession(token)
    cookieStore.delete(sessionCookieName)
    return ok({ success: true })
  } catch (error) {
    return fail(error)
  }
}

