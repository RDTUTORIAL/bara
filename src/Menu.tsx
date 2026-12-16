import { Routes, useMatch } from 'react-router-dom'
import { createContext, useContext, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import type { Output } from '../apps/api/src/access/contracts'
import { localAccess, request } from './access'
import * as demo from './order'

const client = new QueryClient({ defaultOptions: { queries: { retry: false, refetchInterval: 30000 } } })
export const hourLabel = (minutes: number) => String(minutes / 60).padStart(2, '0') + '.00'
const time = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Makassar',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
export const wita = (iso: string) => time.format(new Date(iso))
export const windowLabel = (slot: { startsAt: string; endsAt: string }) =>
  wita(slot.startsAt) + ' – ' + wita(slot.endsAt)

type Catalog = Output<'catalog'>
type Store = Output<'store'>
type Product = Catalog['items'][number]
type Kind = Product['options'][number]['kind']

// Artwork and the ordering of the five pilot recipes are fixed. Live prices never fall back to demo values.
function project(catalog?: Catalog, store?: Store) {
  const product = (slug: string) => catalog?.items.find((p) => p.slug === slug)
  const zones = store
    ? demo.zones.flatMap(({ code }) => {
        const z = store.zones.find((item) => item.code === code)
        return z ? [{ code, name: z.name, fee: z.fee, eta: z.minMinutes + '–' + z.maxMinutes }] : []
      })
    : demo.zones
  const area = (name?: string) => zones.find((z) => z.name === name)
  const variant = (slug: string, large = false) =>
    product(slug)!.variants.find((v) => v.sizeCm === (large ? 33 : 28))!.price
  const pizzas = demo.pizzas.map((p) => {
    if (!catalog) return p
    const { slug, name, ingredients, filters, origins } = product(p.slug)!
    return { slug, name, ingredients, filters, origins, price: variant(slug) }
  })
  const options = <T extends { id: string; name: string; price: number }>(
    slug: string,
    kind: Kind,
    list: T[],
  ) =>
    list.map((o) => {
      if (!catalog) return { ...o, available: true }
      const opt = product(slug)?.options.find((v) => v.kind === kind && v.code === o.id)
      return { ...o, available: !!opt?.available, price: opt?.price ?? 0, name: opt?.name ?? o.name }
    })
  function selection(item: demo.Line) {
    const r = item.recipe
    const all = product(item.slug)?.options ?? []
    const find = (kind: Kind, code: string) => all.find((o) => o.kind === kind && o.code === code)
    return r
      ? [find('base', r.base), find('cheese', r.cheese), ...r.toppings.map((code) => find('topping', code))]
      : item.extras.map((code) => find('extra', code))
  }
  function unit(item: demo.Line) {
    if (!catalog) return demo.unit(item)
    return variant(item.slug, item.large) + selection(item).reduce((sum, o) => sum + (o?.price ?? 0), 0)
  }
  function available(item: demo.Line) {
    if (!catalog) return true
    const p = product(item.slug)
    return !!p?.active && (store?.paused || p.available) && selection(item).every((o) => o?.available)
  }
  function totals(items: demo.Line[], delivery: boolean, name?: string) {
    const subtotal = items.reduce((sum, l) => sum + unit(l) * l.qty, 0)
    const fee = delivery && subtotal ? (area(name)?.fee ?? 0) : 0
    return { subtotal, fee, total: subtotal + fee }
  }
  const opens = store?.opensAtMinute ?? 960,
    closes = store?.closesAtMinute ?? 1380
  return {
    pizzas,
    zones,
    store,
    area,
    available,
    unit,
    totals,
    opens,
    closes,
    hours: hourLabel(opens) + ' – ' + hourLabel(closes) + ' WITA',
    extras: (slug: string) => options(slug, 'extra', demo.extras),
    bases: options('racik', 'base', demo.bases),
    cheeses: options('racik', 'cheese', demo.cheeses),
    choices: options('racik', 'topping', demo.choices),
    toppingLimit: catalog?.maxToppings ?? demo.toppingLimit,
    crustPrice: catalog ? variant('racik') : demo.crustPrice,
  }
}

async function readMenu() {
  const [catalog, store] = await Promise.all([request('catalog', undefined), request('store', undefined)])
  return { ...project(catalog, store), received: performance.now() }
}
const Menu = createContext({ ...project(), received: 0 })
export const useMenu = () => useContext(Menu)
export function refreshMenu() {
  return client.invalidateQueries({ queryKey: ['menu'] })
}

type MenuProps = { children: ReactNode; ordersRoute: ReactNode }
function LiveMenu({ children, ordersRoute }: MenuProps) {
  const readingOrder = useMatch('/pesanan/:id?')
  const result = useQuery({ queryKey: ['menu'], queryFn: readMenu })
  if (readingOrder && result.isError && !result.data)
    return (
      <main id="utama">
        <Routes>{ordersRoute}</Routes>
      </main>
    )
  if (!result.data)
    return (
      <main className="shop wrap empty">
        <h1 className="page-title">{result.isError ? 'Menu belum tersedia.' : 'Menyiapkan menu…'}</h1>
        {result.isError && (
          <button className="button" onClick={() => void result.refetch()}>
            Coba lagi
          </button>
        )}
      </main>
    )
  return (
    <Menu.Provider value={result.data}>
      {result.isError && (
        <div className="menu-warning" role="alert">
          Harga dan jadwal terakhir belum diperbarui.{' '}
          <button onClick={() => void result.refetch()}>Coba lagi</button>
        </div>
      )}
      {children}
    </Menu.Provider>
  )
}

export function MenuProvider({ children, ordersRoute }: MenuProps) {
  return (
    <QueryClientProvider client={client}>
      {localAccess ? <LiveMenu ordersRoute={ordersRoute}>{children}</LiveMenu> : children}
    </QueryClientProvider>
  )
}
