import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Output } from '../apps/api/src/access/contracts'
import { localAccess, request, requestKey, AccessError, type Session } from './access'
import { useCart } from './Cart'
import { refreshMenu } from './Menu'
import { line, type Details, type Line } from './order'

type Attempt = { quoteId: string; key: string }
const storageKey = 'bara-pending-order'
function read(): Attempt | undefined {
  if (!localAccess) return
  try {
    const value = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null')
    if (value && /^[\da-f-]{36}$/.test(value.quoteId) && /^[\da-f]{32}$/.test(value.key))
      return { quoteId: value.quoteId, key: value.key }
  } catch {
    /* Keep the in-memory attempt when storage is disabled. */
  }
}

function orderedLines(order: Output<'order'>): Line[] {
  return order.items.map(({ slug, qty, sizeCm, options }) => {
    const codes = (kind: string) =>
      options
        .filter((o) => o.kind === kind)
        .map((o) => o.code)
        .sort()
    return {
      ...line(slug, sizeCm === 33, codes('extra'), qty),
      ...(slug === 'racik' && {
        recipe: { base: codes('base')[0], cheese: codes('cheese')[0], toppings: codes('topping') },
      }),
    }
  })
}

export function usePurchase() {
  const navigate = useNavigate()
  const { complete } = useCart()
  const [initial] = useState(read)
  const current = useRef(initial)
  const mounted = useRef(true)
  const [state, setState] = useState<
    'checking' | 'uncertain' | 'missing' | 'sessionChanged' | 'saving' | undefined
  >(initial ? 'checking' : undefined)

  function remember(attempt?: Attempt) {
    current.current = attempt
    try {
      if (attempt) sessionStorage.setItem(storageKey, JSON.stringify(attempt))
      else sessionStorage.removeItem(storageKey)
    } catch {
      /* The history page remains available. */
    }
  }
  function finish(order: Output<'order'>) {
    if (!mounted.current || !current.current) return
    remember()
    complete(orderedLines(order))
    navigate('/pesanan/' + order.id, { replace: true })
    void refreshMenu()
  }
  async function recover() {
    const pending = current.current
    if (!pending) return
    setState('checking')
    try {
      const session = await request('session', undefined)
      const { orderId } = await request('resolveOrder', undefined, session, pending.quoteId)
      if (!orderId) {
        remember()
        setState('missing')
        return
      }
      finish(await request('order', undefined, undefined, orderId))
    } catch (error) {
      setState(error instanceof AccessError && error.status === 404 ? 'sessionChanged' : 'uncertain')
    }
  }
  useEffect(() => {
    mounted.current = true
    if (initial) void recover()
    return () => {
      mounted.current = false
    }
  }, [])

  async function place(session: Session, quoteId: string, details: Details) {
    const attempt = current.current?.quoteId === quoteId ? current.current : { quoteId, key: requestKey() }
    remember(attempt)
    setState('saving')
    const { name, phone, address, delivery } = details
    try {
      const order = await request(
        'createOrder',
        { quoteId, contact: { name, phone }, ...(delivery && { address }), paymentMethod: 'SNAP' },
        session,
        undefined,
        undefined,
        attempt.key,
      )
      finish(order)
    } catch (error) {
      if (
        error instanceof AccessError &&
        error.status >= 400 &&
        error.status < 500 &&
        error.code !== 'KEY_REUSED'
      ) {
        remember()
        setState(undefined)
        throw error
      }
      setState('uncertain')
    }
  }
  return {
    state,
    place,
    recover,
    resume() {
      remember()
      setState(undefined)
    },
  }
}
