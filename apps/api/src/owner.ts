import { randomBytes } from 'node:crypto'
import { email, password } from './access/contracts.js'
import { saveOwner } from './access/staff.js'
import { readConfig } from './config.js'
import { Database } from './database.js'

const config = readConfig(process.env)
const db = new Database(config.databaseUrl)
try {
  if (config.mode === 'test') throw new Error()
  const address = email.parse(process.argv[2])
  const chosen = process.env.BARA_OWNER_PASSWORD
  const secret = chosen ? password.parse(chosen) : 'bara-' + randomBytes(6).toString('hex').match(/.{4}/g)!.join('-')
  await saveOwner(db, address, secret)
  console.log('Masuk di', config.webOrigin + '/staf')
  console.log('Email:', address)
  if (!chosen) console.log('Sandi:', secret)
} catch {
  console.error('Akun pemilik gagal dibuat. Periksa email, sandi (8 karakter atau lebih) dan database.')
  process.exitCode = 1
} finally {
  await db.$disconnect()
}
