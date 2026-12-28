import { stageDomain } from './access/stage-domain.ts'
import { createHash, randomBytes } from 'node:crypto'
import { homedir } from 'node:os'
import { join } from 'node:path'

export function readConfig(env: NodeJS.ProcessEnv) {
  const mode = env.APP_ENV
  const databaseUrl = env.DATABASE_URL ?? ''
  const port = env.API_PORT ?? '3000'
  const staging = mode === 'staging'
  const vercel = mode === 'vercel'
  const domain = staging ? stageDomain(env.BARA_STAGE_DOMAIN) : vercel ? stageDomain(env.BARA_SITE_DOMAIN) : undefined
  const invalid = () =>
    new Error(
      domain ? 'Konfigurasi ' + mode + ' tidak valid.' : 'Konfigurasi lokal tidak valid. Periksa apps/api/.env.',
    )

  // Local services may only access the dedicated loopback database. No URL overrides.
  const db = /^postgresql:\/\/bara:([A-Za-z0-9_-]+)@127\.0\.0\.1:([1-9]\d{0,4})\/(bara|bara_test)$/.exec(
    databaseUrl,
  )
  if (env.PAYMENTS_MODE !== 'disabled' && env.PAYMENTS_MODE !== 'sandbox') throw invalid()
  if (staging) {
    if (
      env.NODE_ENV !== 'production' ||
      port !== '3000' ||
      !/^postgresql:\/\/bara:[a-f0-9]{64}@db:5432\/bara_staging$/.test(databaseUrl)
    )
      throw invalid()
  } else if (vercel) {
    // Functions share the transaction pooler (6543). Migrations and scripts use the session pooler (5432).
    if (
      env.NODE_ENV !== 'production' ||
      !/^postgresql:\/\/postgres\.[a-z]{20}:[^\s@/?#]+@aws-\d-[a-z0-9-]+\.pooler\.supabase\.com:(?:5432|6543)\/postgres$/.test(
        databaseUrl,
      )
    )
      throw invalid()
  } else if (
    (mode !== 'development' && mode !== 'test') ||
    env.NODE_ENV === 'production' ||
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
      mode === 'test' ||
      !merchantId ||
      !/^[a-zA-Z0-9_-]{3,64}$/.test(merchantId) ||
      !serverKey ||
      !/^SB-Mid-server-[a-zA-Z0-9_~-]{12,128}$/.test(serverKey) ||
      !signatureSecret ||
      !/^[!-~]{16,256}$/.test(signatureSecret)
    )
      throw invalid()
    midtrans = { merchantId, serverKey, signatureSecret }
  }
  let smtp:
    | { host: string; port: number; secure: boolean; requireTLS: boolean; auth: { user: string; pass: string }; from: string }
    | undefined
  if (domain && env.BARA_SMTP_URL) {
    const url = URL.parse(env.BARA_SMTP_URL)
    const from = env.BARA_MAIL_FROM ?? ''
    if (
      !url ||
      !['smtp:', 'smtps:'].includes(url.protocol) ||
      !url.hostname ||
      !url.username ||
      !url.password ||
      !/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(from)
    )
      throw invalid()
    const secure = url.protocol === 'smtps:'
    smtp = {
      host: url.hostname,
      port: Number(url.port) || (secure ? 465 : 587),
      secure,
      requireTLS: !secure,
      auth: { user: decodeURIComponent(url.username), pass: decodeURIComponent(url.password) },
      from: 'BARA <' + from + '>',
    }
  }
  let r2: { endpoint: string; bucket: string; accessKeyId: string; secretAccessKey: string; publicUrl: string } | undefined
  if (mode !== 'test' && env.R2_ACCOUNT_ID) {
    const { R2_ACCOUNT_ID: account, R2_BUCKET: bucket, R2_ACCESS_KEY_ID: accessKeyId, R2_SECRET_ACCESS_KEY: secretAccessKey } = env
    const publicUrl = URL.parse(vercel ? 'https://' + domain : (env.R2_PUBLIC_URL ?? ''))
    if (
      !/^[a-f0-9]{32}$/.test(account!) ||
      !bucket ||
      !/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket) ||
      !accessKeyId ||
      !/^[a-f0-9]{32}$/.test(accessKeyId) ||
      !secretAccessKey ||
      !/^[a-f0-9]{64}$/.test(secretAccessKey) ||
      publicUrl?.protocol !== 'https:' ||
      publicUrl.search ||
      publicUrl.hash
    )
      throw invalid()
    const endpoint = 'https://' + account + '.r2.cloudflarestorage.com'
    r2 = { endpoint, bucket, accessKeyId, secretAccessKey, publicUrl: publicUrl.href.replace(/\/+$/, '') }
  }
  // Functions have no disk that survives a request.
  if (vercel && !r2) throw invalid()
  const key = mode === 'test' ? randomBytes(32).toString('hex') : env.BARA_FACTOR_KEY
  if (!key || !/^[a-f0-9]{64}$/.test(key)) throw invalid()
  const instance = createHash('sha256').update(databaseUrl).digest('hex').slice(0, 16)
  return {
    midtrans,
    smtp,
    r2,
    mode,
    databaseUrl,
    port: Number(port),
    factorKey: Buffer.from(key, 'hex'),
    mediaDir: join(homedir(), '.local', 'state', 'bara', 'media-' + instance),
    mailDir: join(homedir(), '.local', 'state', 'bara', 'mail-' + instance),
    // Vercel serves the site and the API from one origin, without long-lived streams or a mailbox on disk.
    vercel,
    apiHost: vercel ? domain : domain && 'api.' + domain,
    // Customers and staff share one site. Staff pages live under /staf with their own cookie.
    webOrigin: domain ? 'https://' + domain : 'http://127.0.0.1:5183',
  }
}

export type Config = ReturnType<typeof readConfig>
