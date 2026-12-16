import { existsSync } from 'node:fs'
import { defineConfig } from 'prisma/config'
import { readConfig } from './src/config.ts'

if (existsSync('.env')) process.loadEnvFile('.env')

// Client generation also runs in clean builds without a database.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'node prisma/seed.mjs' },
  ...(process.env.DATABASE_URL && { datasource: { url: readConfig(process.env).databaseUrl } }),
})
