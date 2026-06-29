import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common'
import { Request } from 'express'
import { IncomingMessage } from 'http'

export interface ImUser {
  userId: string
}

export interface AuthenticatedRequest extends Request {
  user: ImUser
}

export interface ImAuthPayload {
  key: string
  userId: string
}

@Injectable()
export class ImAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>()
    request.user = validateImAuth({
      key: getHeaderValue(request.headers['x-im-key']),
      userId: getHeaderValue(request.headers['x-im-user-id']),
    })
    return true
  }
}

export function validateImAuth(payload: ImAuthPayload): ImUser {
  const expectedKey = process.env.IM_KEY
  if (!expectedKey) {
    throw new UnauthorizedException('IM_KEY is not configured')
  }

  if (!payload.key || payload.key !== expectedKey) {
    throw new UnauthorizedException('Invalid IM key')
  }

  if (!payload.userId) {
    throw new UnauthorizedException('Missing IM user id')
  }

  return { userId: payload.userId }
}

export function getImAuthFromRequest(request: IncomingMessage): ImAuthPayload {
  const host = request.headers.host || 'localhost'
  const url = new URL(request.url || '/', `http://${host}`)

  return {
    key: url.searchParams.get('key') || getHeaderValue(request.headers['x-im-key']),
    userId: url.searchParams.get('userId') || getHeaderValue(request.headers['x-im-user-id']),
  }
}

function getHeaderValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] || ''
  }

  return value || ''
}
