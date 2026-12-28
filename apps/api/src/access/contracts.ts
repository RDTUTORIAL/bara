import { operationRoutes } from './operation-contracts.js'
import { paymentRoutes } from './payment-contracts.js'
import { orderRoutes, phone, token } from './order-contracts.js'
export {token}
import { catalogRoutes } from './catalog-contracts.js'
import { z } from 'zod'

export const email = z.email().max(254).toLowerCase()
export const password = z.string().min(15).max(128)
const credentials = z.strictObject({ email, password })
const confirm = z.strictObject({ token, password })
const ok = z.strictObject({ ok: z.literal(true) })
const profile = z.strictObject({
  name: z.string().trim().min(2).max(80),
  phone,
})
const address = z.strictObject({
  label: z.string().trim().min(1).max(40),
  address: z.string().trim().min(8).max(300),
  zone: z.string().trim().min(1).max(40),
})
const info = z.strictObject({ email, name: z.string(), phone: z.string() })
const saved = address.extend({ id: z.uuid() })
const staffRole = z.enum(['KITCHEN', 'CASHIER', 'ADMIN', 'OWNER'])
const code = z.string().regex(/^\d{6}$/)
const member = z.strictObject({
  id: z.uuid(), email, role: staffRole, active: z.boolean(), version: z.number().int(), invited: z.boolean(),
})
const change = z.strictObject({
  role: staffRole.optional(), active: z.boolean().optional(),
  reason: z.enum(['ROLE_CHANGE', 'SHIFT_END', 'ACCESS_RESTORED', 'ACCESS_REVOKED']),
}).refine(v => v.role !== undefined || v.active !== undefined)
const session = z.strictObject({
  actor: z.strictObject({
    role: z.enum(['GUEST', 'CUSTOMER', 'ANONYMOUS', ...staffRole.options]),
    id: z.uuid().optional(),
  }),
  csrfToken: token,
  expiresAt: z.iso.datetime(),
})
export const failure = z.strictObject({
  code: z.string(), message: z.string(), requestId: z.uuid(),
  fields: z.array(z.strictObject({ path: z.string(), message: z.string() })),
})

type Route = {
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  path: string
  status: number
  input?: z.ZodType
  output?: z.ZodType
  auth?: 'CUSTOMER' | 'STAFF' | 'ADMIN' | 'OWNER'
  public?: boolean
  limited?: boolean
}

export const orderHint = z.strictObject({ number: z.string().regex(/^BR-[A-F0-9]{16}$/), version: z.int().positive() })
export const routes = {
  orderEvents: {method:'GET',path:'/orders/:id/events',status:200},
  staffEvents: {method:'GET',path:'/staff/events',status:200,auth:'STAFF'},
  ...catalogRoutes,
  ...orderRoutes,
  ...operationRoutes,
  ...paymentRoutes,
  session: { method: 'GET', path: '/session', status: 200, output: session },
  register: { method: 'POST', path: '/accounts', status: 202, input: credentials, output: ok, limited: true },
  verify: { method: 'POST', path: '/account-verifications', status: 200, input: confirm, output: ok, limited: true },
  reset: { method: 'POST', path: '/password-resets', status: 202, input: z.strictObject({ email }), output: ok, limited: true },
  recover: { method: 'POST', path: '/password-resets/confirm', status: 200, input: confirm, output: ok, limited: true },
  login: { method: 'POST', path: '/sessions', status: 200, input: credentials, output: session, limited: true },
  logout: { method: 'DELETE', path: '/sessions/current', status: 204 },
  me: { method: 'GET', path: '/me', status: 200, output: info, auth: 'CUSTOMER' },
  profile: { method: 'PATCH', path: '/me', status: 200, input: profile.partial(), output: info, auth: 'CUSTOMER' },
  addresses: { method: 'GET', path: '/me/addresses', status: 200, output: z.strictObject({ items: z.array(saved) }), auth: 'CUSTOMER' },
  addAddress: { method: 'POST', path: '/me/addresses', status: 201, input: address, output: saved, auth: 'CUSTOMER' },
  editAddress: { method: 'PATCH', path: '/me/addresses/:id', status: 200, input: address.partial(), output: saved, auth: 'CUSTOMER' },
  removeAddress: { method: 'DELETE', path: '/me/addresses/:id', status: 204, auth: 'CUSTOMER' },
  staffSession: { method: 'GET', path: '/staff/session', status: 200, output: session },
  enroll: { method: 'POST', path: '/staff/enrollments', status: 200, input: z.strictObject({ token }), output: z.strictObject({ email, secret: z.string() }), limited: true },
  activate: { method: 'POST', path: '/staff/activations', status: 200, input: confirm.extend({ code }), output: session, limited: true },
  staffLogin: { method: 'POST', path: '/staff/sessions', status: 200, input: credentials.extend({ code }), output: session, limited: true },
  reauth: { method: 'POST', path: '/staff/reauthentications', status: 200, input: z.strictObject({ password, code }), output: ok, auth: 'STAFF', limited: true },
  staffLogout: { method: 'DELETE', path: '/staff/sessions/current', status: 204, auth: 'STAFF' },
  staffUsers: { method: 'GET', path: '/staff/users', status: 200, auth: 'OWNER', output: z.strictObject({ items: z.array(member) }) },
  invite: { method: 'POST', path: '/staff/users', status: 201, input: z.strictObject({ email, role: staffRole }), output: member, auth: 'OWNER', limited: true },
  changeStaff: { method: 'PATCH', path: '/staff/users/:id', status: 200, input: change, output: member, auth: 'OWNER' },
} as const satisfies Record<string, Route>

export type Operation = keyof typeof routes
export type Definition = Route
export type Input<K extends Operation> = typeof routes[K] extends { input: infer T extends z.ZodType } ? z.output<T> : undefined
export type Output<K extends Operation> = typeof routes[K] extends { output: infer T extends z.ZodType } ? z.output<T> : void
