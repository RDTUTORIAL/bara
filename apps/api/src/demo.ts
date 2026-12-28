import { randomBytes } from 'node:crypto'
import { TOTP } from 'otpauth'
import { createFactor, factorSecret, hashPassword } from './access/credentials.js'
import { lockMembership } from './access/staff.js'
import { readConfig } from './config.js'
import { Database } from './database.js'

// One synthetic owner for trying the staff site on this computer. Never available to staging.
const email = 'pemilik@example.test'
const config = readConfig(process.env)
if (config.mode !== 'development') throw new Error('Akun uji hanya untuk pengembangan lokal.')
const db = new Database(config.databaseUrl)
try {
  if (process.argv[2] === 'code') {
    const user = await db.user.findUnique({ where: { email } })
    if (!user?.secondFactor || !user.verifiedAt) throw new Error('Buat dulu dengan npm run staff:demo.')
    // Codes work once, and the server also accepts the next one. Skip any code already spent.
    const now = Math.floor(Date.now() / 30000)
    const step = Math.max(now, (user.lastStep ?? 0) + 1)
    if (step > now + 1) {
      console.log('Dua kode terakhir sudah terpakai. Coba lagi dalam 30 detik.')
    } else {
      const secret = factorSecret(config.factorKey, email, user.secondFactor)
      console.log('Kode autentikator:', new TOTP({ secret }).generate({ timestamp: step * 30000 }))
      console.log('Berlaku', Math.ceil(((step + 2) * 30000 - Date.now()) / 1000), 'detik, untuk sekali pakai.')
    }
  } else {
    const password = 'bara-' + randomBytes(8).toString('hex').match(/.{4}/g)!.join('-')
    const data = {
      passwordHash: await hashPassword(password),
      secondFactor: createFactor(config.factorKey, email),
      verifiedAt: new Date(),
      lastStep: null,
      role: 'OWNER' as const,
      active: true,
    }
    await db.$transaction(async (tx) => {
      await lockMembership(tx)
      const user = await tx.user.upsert({
        where: { email },
        create: { email, ...data },
        update: { ...data, version: { increment: 1 } },
      })
      const now = new Date()
      await tx.session.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: now } })
      await tx.accountToken.updateMany({ where: { userId: user.id, consumedAt: null }, data: { consumedAt: now } })
    })
    console.log('Situs staf:', config.staffOrigin + '/staf')
    console.log('Email:', email)
    console.log('Sandi:', password)
    console.log('Kode: jalankan npm run -s staff:code')
  }
} finally {
  await db.$disconnect()
}
