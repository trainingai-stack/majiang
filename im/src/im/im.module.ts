import { Module } from '@nestjs/common'
import { ImAuthGuard } from '../auth/im-auth.guard'
import { ImController } from './im.controller'
import { ImGateway } from './im.gateway'
import { ImService } from './im.service'

@Module({
  controllers: [ImController],
  providers: [ImAuthGuard, ImService, ImGateway],
})
export class ImModule {}
