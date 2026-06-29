import { cookies } from 'next/headers'
import { authenticateAdmin, createSession, sessionCookieName } from '@/lib/admin-store'
import { fail, ok, readJsonBody } from '@/lib/api'

export async function POST(request: Request) {
  try {
    const body = await readJsonBody<{ email?: unknown; password?: unknown }>(request)
    const admin = authenticateAdmin(String(body.email || ''), String(body.password || ''))
    const { token } = createSession(admin.id)
    const cookieStore = await cookies()
    cookieStore.set(sessionCookieName, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 12
    })
    return ok({ admin })
  } catch (error) {
    return fail(error)
  }
}

