import type { OnModuleDestroy } from '@nestjs/common'
import { PrismaPg } from '@prisma/adapter-pg'
import { supabaseCa } from './supabase-ca.js'
import { PrismaClient } from './generated/prisma/client.js'

export class Database extends PrismaClient implements OnModuleDestroy {
  constructor(connectionString: string) {
    const remote = new URL(connectionString).hostname.endsWith('.pooler.supabase.com')
    const adapter = new PrismaPg({
      connectionString,
      max: 5,
      connectionTimeoutMillis: remote ? 8000 : 1200,
      query_timeout: remote ? 8000 : 2000,
      ...(remote && { ssl: { ca: supabaseCa } }),
    })
    super({ adapter })
  }

  async onModuleDestroy() {
    await this.$disconnect()
  }
}
