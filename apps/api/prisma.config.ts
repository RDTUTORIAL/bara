import { existsSync } from 'node:fs'
import { defineConfig } from 'prisma/config'
import { readConfig } from './src/config.ts'

if (existsSync('.env')) process.loadEnvFile('.env')

// Client generation also runs in builds, where the database is missing or not to be touched.
const generating = process.argv.includes('generate')

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'node prisma/seed.mjs' },
  ...(!generating &&
    process.env.DATABASE_URL && { datasource: { url: readConfig(process.env).databaseUrl } }),
})
