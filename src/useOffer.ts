import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { Input, Output } from '../apps/api/src/access/contracts'
import { AccessError, localAccess, request } from './access'
import { useMenu, refreshMenu, windowLabel } from './Menu'
import { times, type Line } from './order'

export type Quote = Output<'quote'>
function choices(items: Line[]): Input<'quote'>['items'] {
  return items.map((item) => {
    if (item.recipe) return { slug: 'racik', sizeCm: 28, recipe: item.recipe, qty: item.qty }
    const slug = item.slug
    if (slug !== 'margherita' && slug !== 'bianca' && slug !== 'pedas' && slug !== 'matah')
      throw new Error('Menu tidak tersedia.')
    return { slug, sizeCm: item.large ? 33 : 28, extras: item.extras, qty: item.qty }
  })
}

export function useOffer(
  items: Line[],
  delivery: boolean,
  zone: string,
  step: number,
  time: string,
  move: (n: number) => void,
) {
  const { area, store, hours, available } = useMenu()
  const code = area(zone)?.code
  const missing = delivery && !code
  const slots = useQuery({
    queryKey: ['slots', delivery, code, store?.version],
    enabled: localAccess && step === 2 && !missing,
    queryFn: () => request('slots', delivery ? { mode: 'DELIVERY', zone: code! } : { mode: 'PICKUP' }),
  })
  const windows = slots.data?.items ?? []
  const options = localAccess
    ? windows.length
      ? [
          { id: 'ASAP', label: 'Segera · ' + windowLabel(windows[0]) },
          ...windows.map((w) => ({ id: w.id, label: windowLabel(w) })),
        ]
      : []
    : times.map((id) => ({ id, label: id }))
  const [quote, setQuote] = useState<Quote>()
  const [pending, setPending] = useState(false)
  const [approved, setApproved] = useState(false)
  const [message, setMessage] = useState('')
  const attempt = useRef(0)
  const input = JSON.stringify([items, delivery, code, time])
  useEffect(() => {
    setMessage('')
    setApproved(false)
    setQuote(undefined)
    setPending(false)
    if (localAccess && step === 3) move(2)
    return () => {
      attempt.current++
    }
  }, [input])
  function back(n: number) {
    attempt.current++
    setQuote(undefined)
    setPending(false)
    setMessage('')
    setApproved(false)
    move(n)
  }
  function issue() {
    if (!localAccess) return ''
    if (missing) return 'Pilih area antar yang tersedia.'
    if (items.some((i) => !available(i))) return 'Ada pilihan yang habis. Periksa keranjangmu.'
    if (slots.isError) return 'Jadwal belum bisa dimuat.'
    if (slots.isPending) return 'Mencari waktu yang tersedia…'
    if (windows.length) return ''
    if (store?.paused) return 'Layanan sedang dijeda.'
    if (!store?.open) return 'Jam layanan ' + hours + '.'
    return 'Belum ada waktu tersedia hari ini.'
  }
  async function submit() {
    if (pending || approved) return
    const ticket = ++attempt.current
    setPending(true)
    setMessage('')
    try {
      const session = await request('session', undefined)
      if (ticket !== attempt.current) return
      let slotId = time
      let notice = ''
      if (step === 3 && quote) {
        try {
          await request('confirmQuote', undefined, session, quote.id)
          if (ticket === attempt.current) setApproved(true)
          return
        } catch (e) {
          if (!(e instanceof AccessError) || !['PRICE_CHANGED', 'QUOTE_EXPIRED'].includes(e.code)) throw e
          // A refresh must keep the original arrival window, even if ASAP now points elsewhere.
          slotId = quote.fulfillment.slotId
          notice = e.message
        }
      }
      if (ticket !== attempt.current) return
      const next = await request(
        'quote',
        {
          items: choices(items),
          fulfillment: delivery ? { mode: 'DELIVERY', zone: code!, slotId } : { mode: 'PICKUP', slotId },
        },
        session,
      )
      if (ticket !== attempt.current) return
      setQuote(next)
      setMessage(notice)
      move(3)
      void refreshMenu()
    } catch (error) {
      if (ticket !== attempt.current) return
      setMessage(
        error instanceof AccessError
          ? error.message
          : 'Tidak bisa memeriksa harga. Periksa koneksi dan coba lagi.',
      )
      setQuote(undefined)
      move(2)
      void refreshMenu()
      if (!missing) void slots.refetch()
    } finally {
      if (ticket === attempt.current) setPending(false)
    }
  }
  return {
    quote,
    options,
    issue: issue(),
    message,
    pending,
    approved,
    submit,
    back,
    retry: () => {
      void refreshMenu()
      if (!missing) void slots.refetch()
    },
  }
}
