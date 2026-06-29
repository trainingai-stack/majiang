import { NextResponse } from 'next/server'

export class HttpError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

export function ok<T>(data: T) {
  return NextResponse.json({ data })
}

export function fail(error: unknown) {
  if (error instanceof HttpError) {
    return NextResponse.json(
      { error: { code: error.code, message: error.message } },
      { status: error.status }
    )
  }

  console.error(error)
  return NextResponse.json(
    { error: { code: 'INTERNAL_ERROR', message: '服务暂时不可用' } },
    { status: 500 }
  )
}

export function readSearchParams(request: Request) {
  return new URL(request.url).searchParams
}

export function toPage(searchParams: URLSearchParams) {
  const page = Math.max(1, Number(searchParams.get('page') || 1))
  const pageSize = Math.min(100, Math.max(10, Number(searchParams.get('pageSize') || 20)))
  return { page, pageSize, offset: (page - 1) * pageSize }
}

export async function readJsonBody<T extends Record<string, unknown>>(request: Request): Promise<T> {
  try {
    const body = await request.json()
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new HttpError(400, 'INVALID_BODY', '请求体格式不正确')
    }
    return body as T
  } catch (error) {
    if (error instanceof HttpError) throw error
    throw new HttpError(400, 'INVALID_BODY', '请求体格式不正确')
  }
}

