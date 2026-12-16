import { Staff } from './access/staff.js'
import { Accounts } from './access/accounts.js'
import { CONFIG, accessHttp } from './access/http.js'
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
      await this.db.$queryRaw`SELECT 1 FROM store_settings, sessions LIMIT 0`
      return { status: 'ok' }
    } catch {
      throw new ServiceUnavailableException({ status: 'unavailable' })
    }
  }
}

@Module({ controllers: [HealthController, Accounts, Staff] })
class AppModule {}

export async function createApp(config: Config) {
  const app = await NestFactory.create({
    module: AppModule,
    providers: [{ provide: CONFIG, useValue: config }, { provide: Database, useFactory: () => new Database(config.databaseUrl) }],
  }, { logger: false, abortOnError: false, bodyParser: false })
  accessHttp(app, config)
  return app
}
