import type { OnModuleDestroy } from '@nestjs/common'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from './generated/prisma/client.js'

export class Database extends PrismaClient implements OnModuleDestroy {
  constructor(connectionString: string) {
    const adapter = new PrismaPg({
      connectionString,
      max: 5,
      connectionTimeoutMillis: 1200,
      query_timeout: 2000,
    })
    super({ adapter })
  }

  async onModuleDestroy() {
    await this.$disconnect()
  }
}
