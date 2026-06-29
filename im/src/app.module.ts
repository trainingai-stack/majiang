import { Module } from '@nestjs/common'
import { HealthController } from './health.controller'
import { ImModule } from './im/im.module'

@Module({
  imports: [ImModule],
  controllers: [HealthController],
})
export class AppModule {}
