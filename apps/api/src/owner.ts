import { email } from './access/contracts.js'
import { firstOwner } from './access/staff.js'
import { readConfig } from './config.js'
import { Database } from './database.js'

const config = readConfig(process.env)
const db = new Database(config.databaseUrl)
try {
  if (config.mode !== 'development') throw new Error()
  await firstOwner(db, config, email.parse(process.argv[2]))
  console.log('Undangan pemilik dibuat. Buka kotak surat lokal lewat npm run mail:local.')
} catch {
  console.error('Undangan gagal. Periksa email, database dan status pemilik pertama.')
  process.exitCode = 1
} finally {
  await db.$disconnect()
}
