import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import type { Config } from '../config.js'
import type { Prisma, TokenKind } from '../generated/prisma/client.js'
import { digest, randomToken } from './credentials.js'

export async function issueToken(tx: Prisma.TransactionClient, userId: string, kind: TokenKind) {
  const token = randomToken()
  const now = new Date()
  const expiresAt = new Date(now.getTime() + (kind === 'RESET' ? 15 * 60_000 : 86400_000))
  await tx.accountToken.updateMany({ where: { userId, kind, consumedAt: null }, data: { consumedAt: now } })
  await tx.accountToken.create({ data: { userId, tokenHash: digest(token), kind, expiresAt } })
  return token
}

// Local development delivery only. Neither the API nor Vite serves the inbox.
export async function deliver(config: Config, email: string, kind: 'verify' | 'reset' | 'invite', token: string, secret?: string) {
  const route = kind === 'invite' ? config.staffOrigin + '/staf' : config.shopOrigin + '/akun'
  const letter = { created: Date.now(), email, kind, url: route + '#' + kind + '=' + token, secret }
  await mkdir(config.mailDir, { recursive: true, mode: 0o700 })
  await writeFile(join(config.mailDir, randomUUID() + '.json'), JSON.stringify(letter), { flag: 'wx', mode: 0o600 })
}
