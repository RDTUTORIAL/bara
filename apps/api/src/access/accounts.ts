import { Body, Controller, Inject, Param, Req, UseFilters, UseInterceptors } from '@nestjs/common'
import { setTimeout as delay } from 'node:timers/promises'
import type { Config } from '../config.js'
import { Database } from '../database.js'
import type { Prisma, TokenKind } from '../generated/prisma/client.js'
import type { Input } from './contracts.js'
import { digest, hashPassword, matches } from './credentials.js'
import {
  AccessBoundary, AccessErrors, type AccessRequest, attach, audit, badLogin, badToken,
  CONFIG, describe, Endpoint, fail, logout, missing, newSession, revoke,
} from './http.js'
import { waitUntil } from '@vercel/functions'
import { deliver, issueToken, requireMail } from './mail.js'

const ok = { ok: true }
const profile = { email: true, name: true, phone: true }
const address = { id: true, label: true, address: true, zone: true }

export async function lockUser(tx: Prisma.TransactionClient, id: string) {
  await tx.$queryRaw`SELECT id FROM users WHERE id = ${id} FOR UPDATE`
}

// Lock the user first so token consumption, session creation and revocation are ordered.
export async function consume(tx: Prisma.TransactionClient, token: string, kind: TokenKind) {
  const tokenHash = digest(token)
  const record = await tx.accountToken.findUnique({ where: { tokenHash } })
  if (!record || record.kind !== kind) return badToken()
  await lockUser(tx, record.userId)
  const now = new Date()
  const claimed = await tx.accountToken.updateMany({
    where: { tokenHash, kind, consumedAt: null, expiresAt: { gt: now } }, data: { consumedAt: now },
  })
  if (!claimed.count) return badToken()
  const user = await tx.user.findUniqueOrThrow({ where: { id: record.userId } })
  if (!user.active) return badToken()
  return user
}

async function endPresentingLogin(tx: Prisma.TransactionClient, req: AccessRequest) {
  const id = req.current.userId
  if (!id) return
  await revoke(tx, req.current.id)
  await audit(tx, req.requestId, 'LOGOUT', id, undefined, 'ACCOUNT_LINK')
}

@Controller('api/v1')
@UseFilters(AccessErrors)
@UseInterceptors(AccessBoundary)
export class Accounts {
  constructor(@Inject(Database) private db: Database, @Inject(CONFIG) private config: Config) {}

  @Endpoint('session')
  session(@Req() req: AccessRequest) {
    return describe(req.current, req.raw)
  }

  @Endpoint('register')
  async register(@Body() { email, password }: Input<'register'>) {
    requireMail(this.config)
    const deadline = Date.now() + 150
    const passwordHash = await hashPassword(password)
    const token = await this.db.$transaction(async tx => {
      const row = await tx.user.upsert({
        where: { email }, create: { email, passwordHash, role: 'CUSTOMER' }, update: {}, select: { id: true },
      })
      await lockUser(tx, row.id)
      const result = await tx.user.updateMany({
        where: { id: row.id, role: 'CUSTOMER', verifiedAt: null, active: true }, data: { passwordHash },
      })
      if (result.count) return issueToken(tx, row.id, 'VERIFY')
    })
    return this.sendLetter(email, 'verify', token, deadline)
  }

  @Endpoint('verify')
  async verify(@Req() req: AccessRequest, @Body() { token, password }: Input<'verify'>) {
    await this.db.$transaction(async tx => {
      const user = await consume(tx, token, 'VERIFY')
      if (user.role !== 'CUSTOMER' || user.verifiedAt || !await matches(password, user.passwordHash)) badToken()
      await tx.user.update({ where: { id: user.id }, data: { verifiedAt: new Date() } })
      await endPresentingLogin(tx, req)
      await audit(tx, req.requestId, 'VERIFIED', user.id)
    })
    return ok
  }

  @Endpoint('reset')
  async reset(@Body() { email }: Input<'reset'>) {
    requireMail(this.config)
    const deadline = Date.now() + 150
    const token = await this.db.$transaction(async tx => {
      const user = await tx.user.findUnique({ where: { email } })
      if (!user || !user.verifiedAt || user.role !== 'CUSTOMER' || !user.active) return
      await lockUser(tx, user.id)
      return issueToken(tx, user.id, 'RESET')
    })
    return this.sendLetter(email, 'reset', token, deadline)
  }

  private async sendLetter(email: string, kind: 'verify' | 'reset', token: string | undefined, deadline: number) {
    // Neither a failed letter nor a slow mail server may reveal which addresses have accounts.
    const sending = token && deliver(this.config, email, kind, token).catch(() =>
      console.error('BARA gagal mengirim surat akun. Periksa SMTP atau izin direktori kotak surat.'))
    if (!this.config.smtp) await sending
    else if (sending) waitUntil(sending)
    await delay(Math.max(0, deadline - Date.now()))
    return ok
  }

  @Endpoint('recover')
  async recover(@Req() req: AccessRequest, @Body() { token, password }: Input<'recover'>) {
    const passwordHash = await hashPassword(password)
    await this.db.$transaction(async tx => {
      const user = await consume(tx, token, 'RESET')
      if (user.role !== 'CUSTOMER' || !user.verifiedAt) badToken()
      await tx.user.update({ where: { id: user.id }, data: { passwordHash } })
      await tx.session.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } })
      if (user.id !== req.current.userId) await endPresentingLogin(tx, req)
      await audit(tx, req.requestId, 'PASSWORD_RESET', user.id)
    })
    return ok
  }

  @Endpoint('login')
  async login(@Req() req: AccessRequest, @Body() { email, password }: Input<'login'>) {
    const user = await this.db.user.findUnique({ where: { email } })
    if (!await matches(password, user?.passwordHash) || !user?.verifiedAt || user.role !== 'CUSTOMER' || !user.active) {
      return badLogin()
    }
    const session = await this.db.$transaction(async tx => {
      await lockUser(tx, user.id)
      const valid = await tx.user.findFirst({ where: { id: user.id, active: true, role: 'CUSTOMER', passwordHash: user.passwordHash } })
      if (!valid) badLogin()
      await revoke(tx, req.current.id)
      await audit(tx, req.requestId, 'LOGIN', user.id)
      const next = await newSession(tx, false, user.id)
      if (!req.current.userId) {
        await tx.guestAccess.updateMany({
          where: { sessionId: req.current.id }, data: { sessionId: next.current.id },
        })
      }
      return next
    })
    return attach(req, session)
  }

  @Endpoint('logout')
  signOut(@Req() req: AccessRequest) {
    return logout(this.db, req)
  }

  @Endpoint('me')
  me(@Req() req: AccessRequest) {
    return this.db.user.findUniqueOrThrow({ where: { id: req.current.userId! }, select: profile })
  }

  @Endpoint('profile')
  profile(@Req() req: AccessRequest, @Body() data: Input<'profile'>) {
    return this.db.user.update({ where: { id: req.current.userId! }, data, select: profile })
  }

  @Endpoint('addresses')
  async addresses(@Req() req: AccessRequest) {
    const items = await this.db.address.findMany({
      where: { userId: req.current.userId! }, select: address, orderBy: { id: 'asc' },
    })
    return { items }
  }

  private async checkZone(zone: string | undefined) {
    if (zone && !await this.db.deliveryZone.findFirst({ where: { code: zone, active: true } })) {
      fail(400, 'INVALID_ADDRESS', 'Zona tidak tersedia.', [{ path: 'zone', message: 'Pilih zona lain.' }])
    }
  }

  @Endpoint('addAddress')
  async addAddress(@Req() req: AccessRequest, @Body() data: Input<'addAddress'>) {
    await this.checkZone(data.zone)
    return this.db.address.create({ data: { ...data, userId: req.current.userId! }, select: address })
  }

  @Endpoint('editAddress')
  async editAddress(@Req() req: AccessRequest, @Param('id') id: string, @Body() data: Input<'editAddress'>) {
    await this.checkZone(data.zone)
    const [saved] = await this.db.address.updateManyAndReturn({
      where: { id, userId: req.current.userId! }, data, select: address,
    })
    return saved ?? missing()
  }

  @Endpoint('removeAddress')
  async removeAddress(@Req() req: AccessRequest, @Param('id') id: string) {
    const { count } = await this.db.address.deleteMany({ where: { id, userId: req.current.userId! } })
    if (!count) missing()
  }
}
