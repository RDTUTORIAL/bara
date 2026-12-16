export function readConfig(env: NodeJS.ProcessEnv) {
  const mode = env.APP_ENV
  const databaseUrl = env.DATABASE_URL ?? ''
  const port = env.API_PORT ?? '3000'
  const invalid = () => new Error('Konfigurasi lokal tidak valid. Periksa apps/api/.env.')

  // Phase 1 may only access the dedicated loopback database. No URL overrides.
  const db = /^postgresql:\/\/bara:([A-Za-z0-9_-]+)@127\.0\.0\.1:([1-9]\d{0,4})\/(bara|bara_test)$/.exec(databaseUrl)
  if (
    (mode !== 'development' && mode !== 'test') ||
    env.NODE_ENV === 'production' ||
    env.PAYMENTS_MODE !== 'disabled' ||
    !db || Number(db[2]) > 65535 || db[3] !== (mode === 'test' ? 'bara_test' : 'bara') ||
    !/^[1-9]\d{0,4}$/.test(port) || Number(port) > 65535
  ) throw invalid()

  return { mode, databaseUrl, port: Number(port) }
}

export type Config = ReturnType<typeof readConfig>
