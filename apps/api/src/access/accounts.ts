import { Body, Controller, Inject, Param, Req, UseFilters, UseInterceptors } from '@nestjs/common'
import { Database } from '../database.js'
import type { Prisma } from '../generated/prisma/client.js'
import type { Input } from './contracts.js'
import { hashPassword, matches } from './credentials.js'
import {
  AccessBoundary, AccessErrors, type AccessRequest, attach, audit, badLogin,
  describe, Endpoint, fail, logout, missing, newSession, revoke,
} from './http.js'

const profile = { email: true, name: true, phone: true }
const address = { id: true, label: true, address: true, zone: true }

export async function lockUser(tx: Prisma.TransactionClient, id: string) {
  await tx.$queryRaw`SELECT id FROM users WHERE id = ${id} FOR UPDATE`
}

// Rotate the session and keep the orders this browser already placed as a guest.
async function signIn(tx: Prisma.TransactionClient, req: AccessRequest, userId: string) {
  await revoke(tx, req.current.id)
  const next = await newSession(tx, false, userId)
  if (!req.current.userId) {
    await tx.guestAccess.updateMany({ where: { sessionId: req.current.id }, data: { sessionId: next.current.id } })
  }
  return next
}

@Controller('api/v1')
@UseFilters(AccessErrors)
@UseInterceptors(AccessBoundary)
export class Accounts {
  constructor(@Inject(Database) private db: Database) {}

  @Endpoint('session')
  session(@Req() req: AccessRequest) {
    return describe(req.current, req.raw)
  }

  @Endpoint('register')
  async register(@Req() req: AccessRequest, @Body() { email, password }: Input<'register'>) {
    const passwordHash = await hashPassword(password)
    const session = await this.db.$transaction(async tx => {
      const [user] = await tx.user.createManyAndReturn({
        data: [{ email, passwordHash, role: 'CUSTOMER' }], skipDuplicates: true, select: { id: true },
      })
      if (!user) return fail(409, 'USER_EXISTS', 'Email ini sudah punya akun. Silakan masuk.', [{ path: 'email', message: 'Sudah terdaftar.' }])
      await audit(tx, req.requestId, 'REGISTERED', user.id)
      return signIn(tx, req, user.id)
    })
    return attach(req, session)
  }

  @Endpoint('login')
  async login(@Req() req: AccessRequest, @Body() { email, password }: Input<'login'>) {
    const user = await this.db.user.findUnique({ where: { email } })
    if (!await matches(password, user?.passwordHash) || user?.role !== 'CUSTOMER' || !user.active) {
      return badLogin()
    }
    const session = await this.db.$transaction(async tx => {
      await lockUser(tx, user.id)
      const valid = await tx.user.findFirst({ where: { id: user.id, active: true, role: 'CUSTOMER', passwordHash: user.passwordHash } })
      if (!valid) badLogin()
      await audit(tx, req.requestId, 'LOGIN', user.id)
      return signIn(tx, req, user.id)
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
