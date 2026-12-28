import { operationRoutes } from './operation-contracts.js'
import { paymentRoutes } from './payment-contracts.js'
import { orderRoutes, phone, token } from './order-contracts.js'
export {token}
import { catalogRoutes } from './catalog-contracts.js'
import { z } from 'zod'

export const email = z.email().max(254).toLowerCase()
export const password = z.string().min(8).max(128)
const credentials = z.strictObject({ email, password })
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
const staffName = z.string().trim().min(2).max(80)
const member = z.strictObject({
  id: z.uuid(), email, name: z.string(), role: staffRole, active: z.boolean(), version: z.number().int(),
})
const change = z.strictObject({
  name: staffName, email, password, role: staffRole, active: z.boolean(),
}).partial().refine(v => Object.keys(v).length > 0)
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
  register: { method: 'POST', path: '/accounts', status: 201, input: credentials, output: session, limited: true },
  login: { method: 'POST', path: '/sessions', status: 200, input: credentials, output: session, limited: true },
  logout: { method: 'DELETE', path: '/sessions/current', status: 204 },
  me: { method: 'GET', path: '/me', status: 200, output: info, auth: 'CUSTOMER' },
  profile: { method: 'PATCH', path: '/me', status: 200, input: profile.partial(), output: info, auth: 'CUSTOMER' },
  addresses: { method: 'GET', path: '/me/addresses', status: 200, output: z.strictObject({ items: z.array(saved) }), auth: 'CUSTOMER' },
  addAddress: { method: 'POST', path: '/me/addresses', status: 201, input: address, output: saved, auth: 'CUSTOMER' },
  editAddress: { method: 'PATCH', path: '/me/addresses/:id', status: 200, input: address.partial(), output: saved, auth: 'CUSTOMER' },
  removeAddress: { method: 'DELETE', path: '/me/addresses/:id', status: 204, auth: 'CUSTOMER' },
  staffSession: { method: 'GET', path: '/staff/session', status: 200, output: session },
  staffLogin: { method: 'POST', path: '/staff/sessions', status: 200, input: credentials, output: session, limited: true },
  staffLogout: { method: 'DELETE', path: '/staff/sessions/current', status: 204, auth: 'STAFF' },
  staffUsers: { method: 'GET', path: '/staff/users', status: 200, auth: 'OWNER', output: z.strictObject({ items: z.array(member) }) },
  addStaff: { method: 'POST', path: '/staff/users', status: 201, input: credentials.extend({ name: staffName, role: staffRole }), output: member, auth: 'OWNER', limited: true },
  changeStaff: { method: 'PATCH', path: '/staff/users/:id', status: 200, input: change, output: member, auth: 'OWNER' },
  removeStaff: { method: 'DELETE', path: '/staff/users/:id', status: 204, auth: 'OWNER' },
} as const satisfies Record<string, Route>

export type Operation = keyof typeof routes
export type Definition = Route
export type Input<K extends Operation> = typeof routes[K] extends { input: infer T extends z.ZodType } ? z.output<T> : undefined
export type Output<K extends Operation> = typeof routes[K] extends { output: infer T extends z.ZodType } ? z.output<T> : void
