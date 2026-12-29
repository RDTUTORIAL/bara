export const stages = {
  AWAITING_PAYMENT: 'Menunggu pembayaran',
  AWAITING_ACCEPTANCE: 'Menunggu gerai',
  ACCEPTED: 'Pesanan diterima',
  PREPARING: 'Sedang disiapkan',
  BAKING: 'Sedang dipanggang',
  PACKED: 'Sudah dikemas',
  READY_FOR_PICKUP: 'Siap diambil',
  OUT_FOR_DELIVERY: 'Sedang diantar',
  COMPLETED: 'Pesanan selesai',
  CANCELLED: 'Pesanan dibatalkan',
}
export type Stage = keyof typeof stages

// Staff move an order through four lanes. The overview counts the same lanes.
export const lanes = [
  { id: 'pay', label: 'Belum bayar', icon: 'card', stages: ['AWAITING_PAYMENT'] },
  { id: 'new', label: 'Baru', icon: 'bell', stages: ['AWAITING_ACCEPTANCE'] },
  { id: 'kitchen', label: 'Dapur', icon: 'flame', stages: ['ACCEPTED', 'PREPARING', 'BAKING'] },
  { id: 'ready', label: 'Siap', icon: 'bag', stages: ['PACKED', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY'] },
] as const
export const inLane = (lane: { stages: readonly string[] }, stage: string) => lane.stages.includes(stage)

// Finished steps out of five, shared by the step list and the receipt's ring.
export function stepsDone(stage: Stage) {
  const lane = lanes.findIndex((l) => inLane(l, stage))
  return lane < 0 ? 5 : lane
}

export const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Makassar' }).format(new Date())
// The full number is 16 characters. Its end is enough to call out at the counter.
export const shortNumber = (number: string) => '#' + number.slice(-5)
