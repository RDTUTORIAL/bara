import { OrderEvents } from './events.js'
import { Operations } from './operations/controller.js'
import { Finance } from './payments/finance.js'
import { PaymentWorker } from './payments/worker.js'
import { Midtrans } from './payments/midtrans.js'
import { Payments } from './payments/controller.js'
import { Orders } from './orders/controller.js'
import { Catalog, CLOCK } from './catalog/controller.js'
import { Media, MediaFiles } from './media.js'
import { Management } from './catalog/management.js'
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
      await this.db
        .$queryRaw`SELECT prep_minutes FROM store_settings, sessions, quotes, service_slots, daily_limits, orders, reservations, payments, guest_access, payment_attempts, payment_events, payment_cases, refunds, kitchen_tickets LIMIT 0`
      return { status: 'ok' }
    } catch {
      throw new ServiceUnavailableException({ status: 'unavailable' })
    }
  }
}

@Module({ controllers: [HealthController, MediaFiles, OrderEvents, Accounts, Staff, Catalog, Management, Orders, Payments, Finance, Operations] })
class AppModule {}

export async function createApp(config: Config, now = () => new Date(), transport?: typeof fetch) {
  const app = await NestFactory.create(
    {
      module: AppModule,
      providers: [
        PaymentWorker,
        { provide: Midtrans, useValue: new Midtrans(config, transport) },
        { provide: Media, useValue: new Media(config, transport) },
        { provide: CLOCK, useValue: now },
        { provide: CONFIG, useValue: config },
        { provide: Database, useFactory: () => new Database(config.databaseUrl) },
      ],
    },
    { logger: false, abortOnError: false, bodyParser: false },
  )
  accessHttp(app, config)
  return app
}
