import type { Order, OrderStatus, PaymentStatus, Prisma, Role } from '../generated/prisma/client.js'
import type { Input } from '../access/contracts.js'
import { fail } from '../access/http.js'
import { businessDay, schedule } from '../catalog/rules.js'
import { kitchenHours, settings } from '../catalog/controller.js'
import { usage } from '../orders/inventory.js'

export type Action = Input<'transition'>['action']
export const supervisor = (role: Role) => role === 'OWNER' || role === 'ADMIN'
export const cashier = (role: Role) => role === 'CASHIER' || supervisor(role)
export const kitchen = (role: Role) => role === 'KITCHEN' || supervisor(role)
export function permitted(role: Role, action: Action) {
  if (action === 'CANCEL') return supervisor(role)
  return ['PREPARE', 'BAKE', 'PACK'].includes(action) ? kitchen(role) : cashier(role)
}
export const nextStatus: Record<Action, OrderStatus> = {
  ACCEPT: 'ACCEPTED',
  REJECT: 'CANCELLED',
  CANCEL: 'CANCELLED',
  PREPARE: 'PREPARING',
  BAKE: 'BAKING',
  PACK: 'PACKED',
  READY_FOR_PICKUP: 'READY_FOR_PICKUP',
  DISPATCH: 'OUT_FOR_DELIVERY',
  COMPLETE: 'COMPLETED',
}
export function actions(order: Order, state: PaymentStatus, role: Role): Action[] {
  if (state !== 'PAID') return []
  const choices: Partial<Record<OrderStatus, Action[]>> = {
    AWAITING_ACCEPTANCE: ['ACCEPT', 'REJECT'],
    ACCEPTED: ['PREPARE', 'CANCEL'],
    PREPARING: ['BAKE', 'CANCEL'],
    BAKING: ['PACK', 'CANCEL'],
    PACKED: [order.mode === 'PICKUP' ? 'READY_FOR_PICKUP' : 'DISPATCH', 'CANCEL'],
    READY_FOR_PICKUP: ['COMPLETE', 'CANCEL'],
    OUT_FOR_DELIVERY: ['COMPLETE', 'CANCEL'],
  }
  return (choices[order.fulfillmentStatus] ?? []).filter((a) => permitted(role, a))
}

export async function allocate(tx: Prisma.TransactionClient, order: Order, now: Date) {
  const day = businessDay(now)
  const invalid = () =>
    fail(409, 'SLOT_UNAVAILABLE', 'Waktu yang dijanjikan sudah tidak tersedia. Tolak pesanan dengan alasan.')
  if (businessDay(order.slotId) !== day) return invalid()
  const store = await settings(tx)
  const zone = store.zones.find((z) => z.code === order.zone && z.active)
  if (order.mode === 'DELIVERY' && !zone) return invalid()
  const reserved = await tx.reservation.findMany({ where: { orderId: order.id } })
  if (!reserved.length || reserved.some((r) => r.status !== 'COMMITTED')) return invalid()
  const qty = reserved.reduce((sum, r) => sum + r.qty, 0)
  const hours = await kitchenHours(tx, day)
  const used = await usage(tx, day)
  for (const slot of hours) {
    const at = slot.startsAt.getTime()
    slot.capacity -= (used.hours.get(at) ?? 0) - (at === order.kitchenSlotId.getTime() ? qty : 0)
  }
  // Pausing new checkouts does not invalidate an existing paid allocation.
  const slots = schedule(
    now,
    { ...store, paused: false },
    hours,
    qty,
    zone,
    Math.max(now.getTime(), order.prepStartAt.getTime()),
  )
  const slot = slots.find((s) => s.id === order.slotId.toISOString())
  if (!slot) return invalid()
  const prepStartAt = new Date(slot.prepStartAt),
    kitchenSlotId = new Date(prepStartAt)
  kitchenSlotId.setUTCMinutes(0, 0, 0)
  await tx.order.update({ where: { id: order.id }, data: { prepStartAt, kitchenSlotId } })
}
