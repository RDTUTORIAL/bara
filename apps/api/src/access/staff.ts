import { Body, Controller, Inject, Param, Req, UseFilters, UseInterceptors } from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import type { Config } from '../config.js'
import { Database } from '../database.js'
import type { Prisma, User } from '../generated/prisma/client.js'
import { consume, lockUser } from './accounts.js'
import type { Input } from './contracts.js'
import { createFactor, digest, factorSecret, hashPassword, matches, verifyFactor } from './credentials.js'
import {
  AccessBoundary, AccessErrors, type AccessRequest, attach, audit, badLogin, badToken,
  CONFIG, describe, Endpoint, fail, isStaff, logout, missing, newSession, revoke, unauthorized,
} from './http.js'
import { deliver, issueToken, requireMail } from './mail.js'

type Tx = Prisma.TransactionClient

function member({ id, email, active, role, verifiedAt, version }: User) {
  return { id, email, active, role, version, invited: !verifiedAt }
}

// Serialize membership changes, including the initial invitation and last-owner check.
export async function lockMembership(tx: Tx) {
  await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(240216)`
}

export async function membership(tx: Tx, req?: AccessRequest, allowAdmin = false) {
  await lockMembership(tx)
  if (!req) return
  const session = await tx.session.findFirst({
    where: {
      id: req.current.id, staff: true, revokedAt: null, expiresAt: { gt: new Date() },
      user: { active: true, role: allowAdmin ? { in: ['OWNER', 'ADMIN'] } : 'OWNER', verifiedAt: { not: null } },
    },
  })
  if (!session) return unauthorized()
  if (allowAdmin) return
  if (!session.reauthenticatedAt || Date.now() - session.reauthenticatedAt.getTime() >= 300000) {
    fail(403, 'REAUTH_REQUIRED', 'Konfirmasi ulang sandi dan kode autentikator.')
  }
}

async function invite(db: Database, config: Config, data: Input<'invite'>, req?: AccessRequest) {
  const { email, role } = data
  const encrypted = createFactor(config.factorKey, email)
  const result = await db.$transaction(async tx => {
    await membership(tx, req)
    if (!req && await tx.user.count({ where: { role: 'OWNER', OR: [{ verifiedAt: { not: null } }, { email: { not: email } }] } })) {
      fail(409, 'ALREADY_SETUP', 'Undangan pemilik sudah dibuat.')
    }
    const existing = await tx.user.findUnique({ where: { email } })
    if (existing && (existing.verifiedAt || existing.role !== role || !existing.active)) {
      fail(409, 'USER_EXISTS', 'Alamat email sudah dipakai.')
    }
    const user = existing
      ? await tx.user.update({
        where: { id: existing.id, verifiedAt: null }, data: { secondFactor: encrypted, version: { increment: 1 } },
      })
      : await tx.user.create({ data: { email, role, secondFactor: encrypted } })
    const token = await issueToken(tx, user.id, 'INVITE')
    await audit(tx, req?.requestId ?? randomUUID(), req ? 'INVITED' : 'FIRST_OWNER', req?.current.userId ?? undefined, user.id, role)
    return { token, user: member(user) }
  })
  try {
    await deliver(config, email, 'invite', result.token)
  } catch {
    fail(502, 'MAIL_FAILED', 'Undangan tersimpan, tetapi emailnya gagal terkirim. Buat undangan yang sama sekali lagi.')
  }
  return result.user
}

export function firstOwner(db: Database, config: Config, email: string) {
  return invite(db, config, { email, role: 'OWNER' })
}

function factor(config: Config, user: User, code: string) {
  if (!user.active || !user.secondFactor || !isStaff(user.role)) return badLogin()
  const step = verifyFactor(config.factorKey, user.email, user.secondFactor, code)
  if (step === null || (user.lastStep !== null && step <= user.lastStep)) return badLogin()
  return step
}

@Controller('api/v1')
@UseFilters(AccessErrors)
@UseInterceptors(AccessBoundary)
export class Staff {
  constructor(@Inject(Database) private db: Database, @Inject(CONFIG) private config: Config) {}

  @Endpoint('staffSession')
  session(@Req() req: AccessRequest) {
    return describe(req.current, req.raw)
  }

  // The invitation proves the mailbox. Its factor is shown only here, never sent by email.
  @Endpoint('enroll')
  async enroll(@Body() { token }: Input<'enroll'>) {
    const invitation = await this.db.accountToken.findFirst({
      where: {
        tokenHash: digest(token), kind: 'INVITE', consumedAt: null, expiresAt: { gt: new Date() },
        user: { active: true, verifiedAt: null },
      },
      include: { user: true },
    })
    if (!invitation?.user.secondFactor) return badToken()
    const { email, secondFactor } = invitation.user
    return { email, secret: factorSecret(this.config.factorKey, email, secondFactor) }
  }

  @Endpoint('activate')
  async activate(@Req() req: AccessRequest, @Body() data: Input<'activate'>) {
    const passwordHash = await hashPassword(data.password)
    const session = await this.db.$transaction(async tx => {
      const user = await consume(tx, data.token, 'INVITE')
      if (user.verifiedAt) badToken()
      const lastStep = factor(this.config, user, data.code)
      await tx.user.update({ where: { id: user.id }, data: { passwordHash, verifiedAt: new Date(), lastStep } })
      await revoke(tx, req.current.id)
      await audit(tx, req.requestId, 'ACTIVATED', user.id)
      return newSession(tx, true, user.id)
    })
    return attach(req, session)
  }

  private async authenticate(tx: Tx, id: string | undefined, data: Input<'reauth'>) {
    if (id) await lockUser(tx, id)
    const user = id ? await tx.user.findUnique({ where: { id } }) : null
    if (!await matches(data.password, user?.passwordHash) || !user?.verifiedAt) return badLogin()
    const lastStep = factor(this.config, user, data.code)
    await tx.user.update({ where: { id: user.id }, data: { lastStep } })
    return user.id
  }

  @Endpoint('staffLogin')
  async login(@Req() req: AccessRequest, @Body() data: Input<'staffLogin'>) {
    const user = await this.db.user.findUnique({ where: { email: data.email }, select: { id: true } })
    const session = await this.db.$transaction(async tx => {
      const id = await this.authenticate(tx, user?.id, data)
      await revoke(tx, req.current.id)
      await audit(tx, req.requestId, 'STAFF_LOGIN', id)
      return newSession(tx, true, id)
    })
    return attach(req, session)
  }

  @Endpoint('reauth')
  async reauth(@Req() req: AccessRequest, @Body() data: Input<'reauth'>) {
    await this.db.$transaction(async tx => {
      const id = await this.authenticate(tx, req.current.userId!, data)
      const result = await tx.session.updateMany({
        where: { id: req.current.id, revokedAt: null, expiresAt: { gt: new Date() } },
        data: { reauthenticatedAt: new Date() },
      })
      if (!result.count) unauthorized()
      await audit(tx, req.requestId, 'REAUTHENTICATED', id)
    })
    return { ok: true }
  }

  @Endpoint('staffLogout')
  signOut(@Req() req: AccessRequest) {
    return logout(this.db, req)
  }

  @Endpoint('staffUsers')
  async users() {
    const staff = await this.db.user.findMany({ where: { role: { not: 'CUSTOMER' } }, orderBy: { email: 'asc' } })
    return { items: staff.map(member) }
  }

  @Endpoint('invite')
  invite(@Req() req: AccessRequest, @Body() data: Input<'invite'>) {
    requireMail(this.config)
    return invite(this.db, this.config, data, req)
  }

  @Endpoint('changeStaff')
  async change(@Req() req: AccessRequest, @Param('id') id: string, @Body() data: Input<'changeStaff'>) {
    return this.db.$transaction(async tx => {
      await membership(tx, req)
      const previous = await tx.user.findFirst({ where: { id, role: { not: 'CUSTOMER' } } })
      if (!previous) return missing()
      const version = req.get('If-Match')
      if (!version) fail(428, 'VERSION_REQUIRED', 'Sertakan versi anggota staf.')
      if (version !== '"' + previous.version + '"') fail(412, 'VERSION_CHANGED', 'Muat ulang daftar staf.')
      const role = data.role ?? previous.role
      const active = data.active ?? previous.active
      if (previous.role === 'OWNER' && previous.active && previous.verifiedAt && (!active || role !== 'OWNER')) {
        const others = await tx.user.count({
          where: { role: 'OWNER', active: true, verifiedAt: { not: null }, id: { not: id } },
        })
        if (!others) fail(409, 'LAST_OWNER', 'Harus ada pemilik aktif lainnya.')
      }
      const user = await tx.user.update({ where: { id }, data: { role, active, version: { increment: 1 } } })
      await tx.session.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } })
      await tx.accountToken.updateMany({ where: { userId: id, consumedAt: null }, data: { consumedAt: new Date() } })
      const action = 'STAFF_CHANGE:' + previous.role + '>' + role + (active ? ':ACTIVE' : ':OFF')
      await audit(tx, req.requestId, action, req.current.userId!, id, data.reason)
      req.res.set('ETag', '"' + user.version + '"')
      return member(user)
    })
  }
}
