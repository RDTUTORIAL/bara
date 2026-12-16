import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { readConfig } from '../apps/api/src/config.ts'

const command = process.argv[2]
const envPath = fileURLToPath(new URL('../apps/api/.env', import.meta.url))
if (command !== 'up' && command !== 'down') throw new Error('Gunakan db:up atau db:down.')

if (command === 'up' && !existsSync(envPath)) {
  const template = readFileSync(envPath + '.example', 'utf8')
  const local = template.replace('<LOCAL_PASSWORD>', randomBytes(24).toString('hex'))
  writeFileSync(envPath, local, { flag: 'wx', mode: 0o600 })
  console.log('Konfigurasi lokal dibuat di apps/api/.env.')
}
process.loadEnvFile(envPath)
const config = readConfig(process.env)
if (config.mode !== 'development') throw new Error('Compose lokal hanya untuk pengembangan.')

const url = new URL(config.databaseUrl)
const args = command === 'up' ? ['up', '-d', '--wait', '--wait-timeout', '60'] : ['down']
execFileSync('docker', [
  'compose', '-p', 'bara-local', '-f', fileURLToPath(new URL('compose.yaml', import.meta.url)), ...args,
], {
  env: { ...process.env, BARA_DB_PASSWORD: url.password, BARA_DB_PORT: url.port, BARA_DB_NAME: 'bara' },
  stdio: 'inherit',
})
