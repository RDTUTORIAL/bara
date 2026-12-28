import { Body, Controller, Inject, Param, Req, UseFilters, UseInterceptors } from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import { Database } from '../database.js'
import type { Prisma, User } from '../generated/prisma/client.js'
import { lockUser } from './accounts.js'
import type { Input } from './contracts.js'
import { hashPassword, matches } from './credentials.js'
import {
  AccessBoundary, AccessErrors, type AccessRequest, attach, audit, badLogin,
  describe, Endpoint, fail, isStaff, logout, missing, newSession, revoke, unauthorized,
} from './http.js'

type Tx = Prisma.TransactionClient

function member({ id, email, name, active, role, version }: User) {
  return { id, email, name, active, role, version }
}

// Serialize membership changes, including the last-owner check.
export async function lockMembership(tx: Tx) {
  await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(240216)`
}

export async function membership(tx: Tx, req: AccessRequest, allowAdmin = false) {
  await lockMembership(tx)
  const session = await tx.session.findFirst({
    where: {
      id: req.current.id, staff: true, revokedAt: null, expiresAt: { gt: new Date() },
      user: { active: true, role: allowAdmin ? { in: ['OWNER', 'ADMIN'] } : 'OWNER' },
    },
  })
  if (!session) unauthorized()
}

async function checkEmail(tx: Tx, email: string, id?: string) {
  if (await tx.user.count({ where: { email, id: { not: id } } }))
    fail(409, 'USER_EXISTS', 'Email ini sudah dipakai akun lain.', [{ path: 'email', message: 'Pakai email lain.' }])
}

async function endSessions(tx: Tx, userId: string, except?: string) {
  await tx.session.updateMany({ where: { userId, revokedAt: null, id: { not: except } }, data: { revokedAt: new Date() } })
}

async function keepOwner(tx: Tx, id: string) {
  if (!await tx.user.count({ where: { role: 'OWNER', active: true, id: { not: id } } }))
    fail(409, 'LAST_OWNER', 'Harus ada satu pemilik aktif lainnya.')
}

// Operator command. It creates an owner or gives an existing staff account a new password.
export async function saveOwner(db: Database, email: string, password: string) {
  const passwordHash = await hashPassword(password)
  await db.$transaction(async tx => {
    await lockMembership(tx)
    const old = await tx.user.findUnique({ where: { email } })
    if (old?.role === 'CUSTOMER') throw new Error('Email dipakai akun pelanggan.')
    const data = { passwordHash, role: 'OWNER' as const, active: true }
    const user = old
      ? await tx.user.update({ where: { id: old.id }, data: { ...data, version: { increment: 1 } } })
      : await tx.user.create({ data: { ...data, email, name: 'Pemilik' } })
    await endSessions(tx, user.id)
    await audit(tx, randomUUID(), 'OWNER_SAVED', undefined, user.id)
  })
}

@Controller('api/v1')
@UseFilters(AccessErrors)
@UseInterceptors(AccessBoundary)
export class Staff {
  constructor(@Inject(Database) private db: Database) {}

  @Endpoint('staffSession')
  session(@Req() req: AccessRequest) {
    return describe(req.current, req.raw)
  }

  @Endpoint('staffLogin')
  async login(@Req() req: AccessRequest, @Body() { email, password }: Input<'staffLogin'>) {
    const user = await this.db.user.findUnique({ where: { email } })
    if (!await matches(password, user?.passwordHash) || !user?.active || !isStaff(user.role)) return badLogin()
    const session = await this.db.$transaction(async tx => {
      await lockUser(tx, user.id)
      const valid = await tx.user.count({ where: { id: user.id, active: true, version: user.version } })
      if (!valid) badLogin()
      await revoke(tx, req.current.id)
      await audit(tx, req.requestId, 'STAFF_LOGIN', user.id)
      return newSession(tx, true, user.id)
    })
    return attach(req, session)
  }

  @Endpoint('staffLogout')
  signOut(@Req() req: AccessRequest) {
    return logout(this.db, req)
  }

  @Endpoint('staffUsers')
  async users() {
    const staff = await this.db.user.findMany({
      where: { role: { not: 'CUSTOMER' }, deletedAt: null }, orderBy: [{ role: 'desc' }, { email: 'asc' }],
    })
    return { items: staff.map(member) }
  }

  @Endpoint('addStaff')
  async add(@Req() req: AccessRequest, @Body() { password, ...data }: Input<'addStaff'>) {
    const passwordHash = await hashPassword(password)
    return this.db.$transaction(async tx => {
      await membership(tx, req)
      await checkEmail(tx, data.email)
      const user = await tx.user.create({ data: { ...data, passwordHash } })
      await audit(tx, req.requestId, 'STAFF_ADDED', req.current.userId!, user.id, user.role)
      return member(user)
    })
  }

  @Endpoint('changeStaff')
  async change(@Req() req: AccessRequest, @Param('id') id: string, @Body() { password, ...data }: Input<'changeStaff'>) {
    const passwordHash = password && await hashPassword(password)
    return this.db.$transaction(async tx => {
      await membership(tx, req)
      const previous = await tx.user.findFirst({ where: { id, role: { not: 'CUSTOMER' }, deletedAt: null } })
      if (!previous) return missing()
      const version = req.get('If-Match')
      if (!version) fail(428, 'VERSION_REQUIRED', 'Sertakan versi anggota staf.')
      if (version !== '"' + previous.version + '"') fail(412, 'VERSION_CHANGED', 'Data berubah. Muat ulang daftar staf.')
      if (data.email) await checkEmail(tx, data.email, id)
      const role = data.role ?? previous.role
      const active = data.active ?? previous.active
      if (previous.role === 'OWNER' && previous.active && (!active || role !== 'OWNER')) await keepOwner(tx, id)
      const user = await tx.user.update({
        where: { id }, data: { ...data, ...(passwordHash && { passwordHash }), version: { increment: 1 } },
      })
      // A new name does not sign anyone out. Access changes do, except on the screen that made them.
      if (passwordHash || role !== previous.role || active !== previous.active)
        await endSessions(tx, id, active && role === previous.role ? req.current.id : undefined)
      const action = 'STAFF_CHANGE:' + previous.role + '>' + role + (active ? ':ACTIVE' : ':OFF') + (passwordHash ? ':PASSWORD' : '')
      await audit(tx, req.requestId, action, req.current.userId!, id)
      req.res.set('ETag', '"' + user.version + '"')
      return member(user)
    })
  }

  // Past orders and the audit trail still point at this row, so only the login and personal data go.
  @Endpoint('removeStaff')
  async remove(@Req() req: AccessRequest, @Param('id') id: string) {
    await this.db.$transaction(async tx => {
      await membership(tx, req)
      if (id === req.current.userId) fail(409, 'OWN_ACCOUNT', 'Akun yang sedang dipakai tidak bisa dihapus.')
      const { count } = await tx.user.updateMany({
        where: { id, role: { not: 'CUSTOMER' }, deletedAt: null },
        data: {
          email: 'dihapus-' + id + '@bara.invalid', name: '', phone: '', passwordHash: null,
          active: false, deletedAt: new Date(), version: { increment: 1 },
        },
      })
      if (!count) missing()
      await endSessions(tx, id)
      await audit(tx, req.requestId, 'STAFF_REMOVED', req.current.userId!, id)
    })
  }
}
