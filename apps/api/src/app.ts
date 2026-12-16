import { Controller, Get, Header, Inject, Module, ServiceUnavailableException } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import type { Config } from './config.js'
import { Database } from './database.js'

@Controller('health')
class HealthController {
  constructor(@Inject(Database) private readonly db: Database) {}

  @Get('live')
  @Header('Cache-Control', 'no-store')
  live() {
    return { status: 'ok' }
  }

  @Get('ready')
  @Header('Cache-Control', 'no-store')
  async ready() {
    try {
      // A reachable server with no BARA schema is not ready yet.
      await this.db.storeSettings.findFirst({ select: { id: true } })
      return { status: 'ok' }
    } catch {
      throw new ServiceUnavailableException({ status: 'unavailable' })
    }
  }
}

@Module({ controllers: [HealthController] })
class AppModule {}

export function createApp(config: Config) {
  return NestFactory.create({
    module: AppModule,
    providers: [{ provide: Database, useFactory: () => new Database(config.databaseUrl) }],
  }, { logger: false, abortOnError: false })
}
