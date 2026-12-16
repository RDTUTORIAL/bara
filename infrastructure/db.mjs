import { execFileSync } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { readConfig } from '../apps/api/src/config.ts'

export function localProject(envPath, project) {
  if (project === undefined) {
    const suffix = createHash('sha256').update(envPath).digest('hex').slice(0, 12)
    return 'bara-local-' + suffix
  }
  if (!/^bara-local(-[0-9a-f]{12})?$/.test(project)) throw new Error('Nama proyek database tidak valid.')
  return project
}

if (import.meta.main) {
  const command = process.argv[2]
  const envPath = fileURLToPath(new URL('../apps/api/.env', import.meta.url))
  if (command !== 'up' && command !== 'down') throw new Error('Gunakan db:up atau db:down.')

  if (command === 'up' && !existsSync(envPath)) {
    const template = readFileSync(envPath + '.example', 'utf8')
    const local = template.replace('<LOCAL_PASSWORD>', randomBytes(24).toString('hex'))
    writeFileSync(envPath, local, { flag: 'wx', mode: 0o600 })
    console.log('Konfigurasi lokal dibuat di apps/api/.env.')
  }
  // Upgrade the phase-one file in place without changing the existing database password.
  if (command === 'up' && !/^BARA_FACTOR_KEY=/m.test(readFileSync(envPath, 'utf8'))) {
    appendFileSync(envPath, '\nBARA_FACTOR_KEY=' + randomBytes(32).toString('hex') + '\n')
  }
  process.loadEnvFile(envPath)
  const config = readConfig(process.env)
  if (config.mode !== 'development') throw new Error('Compose lokal hanya untuk pengembangan.')

  const url = new URL(config.databaseUrl)
  const project = localProject(envPath, process.env.BARA_DB_PROJECT)
  const composeFile = fileURLToPath(new URL('compose.yaml', import.meta.url))
  const args = command === 'up' ? ['up', '-d', '--wait', '--wait-timeout', '60'] : ['down']
  execFileSync('docker', ['compose', '-p', project, '-f', composeFile, ...args], {
    env: { ...process.env, BARA_DB_PASSWORD: url.password, BARA_DB_PORT: url.port, BARA_DB_NAME: 'bara' },
    stdio: 'inherit',
  })
}
