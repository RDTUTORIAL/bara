import type { Prisma } from '../generated/prisma/client.js'
import { requestKey } from './order-contracts.js'
import { digest } from './credentials.js'
import { fail, type AccessRequest } from './http.js'

export async function claimKey(
  tx: Prisma.TransactionClient,
  req: AccessRequest,
  operation: string,
  orderId: string,
  input: object,
) {
  const parsed = requestKey.safeParse(req.get('Idempotency-Key'))
  if (!parsed.success) return fail(400, 'INVALID_KEY', 'Kunci permintaan tidak valid.')
  const scope = { sessionId: req.current.id, operation, key: parsed.data }
  const fingerprint = digest(JSON.stringify(input))
  const prior = await tx.requestKey.findUnique({ where: { sessionId_operation_key: scope } })
  if (prior) {
    if (prior.fingerprint !== fingerprint)
      fail(409, 'KEY_REUSED', 'Kunci ini sudah digunakan untuk permintaan lain.')
    return false
  }
  await tx.requestKey.create({ data: { ...scope, orderId, fingerprint } })
  return true
}

export function match(req: AccessRequest, version: number) {
  const etag = req.get('If-Match')
  if (!etag) fail(428, 'VERSION_REQUIRED', 'Sertakan versi terakhir.')
  if (etag !== '"' + version + '"')
    fail(412, 'VERSION_CHANGED', 'Data sudah berubah. Muat ulang sebelum menyimpan.')
}
