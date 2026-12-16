import { createHash, randomBytes } from 'node:crypto'
import { homedir } from 'node:os'
import { join } from 'node:path'

export function readConfig(env: NodeJS.ProcessEnv) {
  const mode = env.APP_ENV
  const databaseUrl = env.DATABASE_URL ?? ''
  const port = env.API_PORT ?? '3000'
  const invalid = () => new Error('Konfigurasi lokal tidak valid. Periksa apps/api/.env.')

  // Local services may only access the dedicated loopback database. No URL overrides.
  const db = /^postgresql:\/\/bara:([A-Za-z0-9_-]+)@127\.0\.0\.1:([1-9]\d{0,4})\/(bara|bara_test)$/.exec(
    databaseUrl,
  )
  if (
    (mode !== 'development' && mode !== 'test') ||
    env.NODE_ENV === 'production' ||
    (env.PAYMENTS_MODE !== 'disabled' && env.PAYMENTS_MODE !== 'sandbox') ||
    !db ||
    Number(db[2]) > 65535 ||
    db[3] !== (mode === 'test' ? 'bara_test' : 'bara') ||
    !/^[1-9]\d{0,4}$/.test(port) ||
    Number(port) > 65535
  )
    throw invalid()

  let midtrans: { merchantId: string; serverKey: string; signatureSecret: string } | undefined
  if (env.PAYMENTS_MODE === 'sandbox') {
    const {
      MIDTRANS_MERCHANT_ID: merchantId,
      MIDTRANS_SERVER_KEY: serverKey,
      MIDTRANS_SIGNATURE_SECRET: signatureSecret,
    } = env
    if (
      mode !== 'development' ||
      !merchantId ||
      !/^[a-zA-Z0-9_-]{3,64}$/.test(merchantId) ||
      !serverKey ||
      !/^SB-Mid-server-[a-zA-Z0-9_-]{12,128}$/.test(serverKey) ||
      !signatureSecret ||
      !/^[!-~]{16,256}$/.test(signatureSecret)
    )
      throw invalid()
    midtrans = { merchantId, serverKey, signatureSecret }
  }
  const key = mode === 'test' ? randomBytes(32).toString('hex') : env.BARA_FACTOR_KEY
  if (!key || !/^[a-f0-9]{64}$/.test(key)) throw invalid()
  const instance = createHash('sha256').update(databaseUrl).digest('hex').slice(0, 16)
  return {
    midtrans,
    mode,
    databaseUrl,
    port: Number(port),
    factorKey: Buffer.from(key, 'hex'),
    mailDir: join(homedir(), '.local', 'state', 'bara', 'mail-' + instance),
    shopOrigin: 'http://127.0.0.1:5173',
    staffOrigin: 'http://127.0.0.1:5174',
  }
}

export type Config = ReturnType<typeof readConfig>
