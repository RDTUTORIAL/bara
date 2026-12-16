import { createHash, randomBytes } from 'node:crypto'
import { homedir } from 'node:os'
import { join } from 'node:path'

export function readConfig(env: NodeJS.ProcessEnv) {
  const mode = env.APP_ENV
  const databaseUrl = env.DATABASE_URL ?? ''
  const port = env.API_PORT ?? '3000'
  const invalid = () => new Error('Konfigurasi lokal tidak valid. Periksa apps/api/.env.')

  // Local services may only access the dedicated loopback database. No URL overrides.
  const db = /^postgresql:\/\/bara:([A-Za-z0-9_-]+)@127\.0\.0\.1:([1-9]\d{0,4})\/(bara|bara_test)$/.exec(databaseUrl)
  if (
    (mode !== 'development' && mode !== 'test') ||
    env.NODE_ENV === 'production' ||
    env.PAYMENTS_MODE !== 'disabled' ||
    !db || Number(db[2]) > 65535 || db[3] !== (mode === 'test' ? 'bara_test' : 'bara') ||
    !/^[1-9]\d{0,4}$/.test(port) || Number(port) > 65535
  ) throw invalid()

  const key = mode === 'test' ? randomBytes(32).toString('hex') : env.BARA_FACTOR_KEY
  if (!key || !/^[a-f0-9]{64}$/.test(key)) throw invalid()
  const instance = createHash('sha256').update(databaseUrl).digest('hex').slice(0, 16)
  return {
    mode, databaseUrl, port: Number(port), factorKey: Buffer.from(key, 'hex'),
    mailDir: join(homedir(), '.local', 'state', 'bara', 'mail-' + instance),
    shopOrigin: 'http://127.0.0.1:5173', staffOrigin: 'http://127.0.0.1:5174',
  }
}

export type Config = ReturnType<typeof readConfig>
