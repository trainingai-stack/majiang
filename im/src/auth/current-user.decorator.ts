import { createParamDecorator, ExecutionContext } from '@nestjs/common'
import { AuthenticatedRequest, ImUser } from './im-auth.guard'

export const CurrentUser = createParamDecorator((_: unknown, context: ExecutionContext): ImUser => {
  const request = context.switchToHttp().getRequest<AuthenticatedRequest>()
  return request.user
})
