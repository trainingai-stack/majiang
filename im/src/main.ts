import 'reflect-metadata'
import { ValidationPipe } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { WsAdapter } from '@nestjs/platform-ws'
import { AppModule } from './app.module'
import { loadEnv } from './config/load-env'

loadEnv()

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  const corsOrigin = process.env.CORS_ORIGIN || '*'

  app.enableCors({
    origin: corsOrigin === '*' ? true : corsOrigin.split(',').map((origin) => origin.trim()),
    credentials: true,
  })
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  )
  app.useWebSocketAdapter(new WsAdapter(app))
  app.setGlobalPrefix('api', { exclude: ['health'] })

  const port = Number(process.env.PORT || 3002)
  await app.listen(port)
}

void bootstrap()
