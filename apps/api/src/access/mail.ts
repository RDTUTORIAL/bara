import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createTransport } from 'nodemailer'
import { randomUUID } from 'node:crypto'
import type { Config } from '../config.js'
import type { Prisma, TokenKind } from '../generated/prisma/client.js'
import { digest, randomToken } from './credentials.js'
import { fail } from './http.js'

export async function issueToken(tx: Prisma.TransactionClient, userId: string, kind: TokenKind) {
  const token = randomToken()
  const now = new Date()
  const expiresAt = new Date(now.getTime() + (kind === 'RESET' ? 15 * 60_000 : 86400_000))
  await tx.accountToken.updateMany({ where: { userId, kind, consumedAt: null }, data: { consumedAt: now } })
  await tx.accountToken.create({ data: { userId, tokenHash: digest(token), kind, expiresAt } })
  return token
}

// Refuse before creating anything when the letter could never arrive.
export function requireMail(config: Config) {
  if (config.vercel && !config.smtp)
    fail(503, 'MAIL_UNAVAILABLE', 'Email akun belum aktif di situs ini. Kamu tetap bisa memesan tanpa akun.')
}

const letters = {
  verify: ['Verifikasi email BARA', 'Buka tautan ini untuk mengaktifkan akunmu. Berlaku 24 jam.'],
  reset: ['Atur ulang sandi BARA', 'Buka tautan ini untuk membuat sandi baru. Berlaku 15 menit.'],
  invite: ['Undangan staf BARA', 'Buka tautan ini untuk membuat sandi dan memasang kode autentikator. Berlaku 24 jam.'],
}

// Without SMTP, letters stay in a private directory. Neither the API nor Vite serves it.
export async function deliver(config: Config, email: string, kind: 'verify' | 'reset' | 'invite', token: string) {
  const route = config.webOrigin + (kind === 'invite' ? '/staf' : '/akun')
  const url = route + '#' + kind + '=' + token
  if (config.smtp) {
    const { from, ...server } = config.smtp
    const [subject, text] = letters[kind]
    await createTransport({ ...server, connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000 }).sendMail({
      from, to: email, subject,
      text: text + '\n\n' + url + '\n\nAbaikan surat ini jika kamu tidak memintanya.',
    })
    return
  }
  const letter = { created: Date.now(), email, kind, url }
  await mkdir(config.mailDir, { recursive: true, mode: 0o700 })
  await writeFile(join(config.mailDir, randomUUID() + '.json'), JSON.stringify(letter), { flag: 'wx', mode: 0o600 })
}
