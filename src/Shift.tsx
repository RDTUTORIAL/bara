import { useEffect, useRef, useState, type ReactNode } from 'react'
import { request, type Access } from './access'
import { submit } from './Account'
import { hourLabel } from './Menu'
import { Button } from './motion'
import type { Output } from '../apps/api/src/access/contracts'

export type Store = Output<'staffStore'>
export type Product = Output<'editProduct'>
export const amount = (fields: FormData, key: string) => Number(fields.get(key))

export function Amount({
  name,
  value,
  label,
  min = 0,
  max = 10000000,
  unit,
}: {
  name: string
  value?: number
  label: string
  min?: number
  max?: number
  unit?: string
}) {
  return (
    <label className="amount-field">
      {label}
      <span>
        {unit && <i>{unit}</i>}
        <input
          type="number"
          inputMode="numeric"
          name={name}
          required
          min={min}
          max={max}
          step="1"
          defaultValue={value}
        />
      </span>
    </label>
  )
}
export function Switch({ name, value, label }: { name: string; value: boolean; label: string }) {
  return (
    <label className="switch">
      <input type="checkbox" role="switch" name={name} defaultChecked={value} />
      {label}
    </label>
  )
}

// Every management page reads the same two resources. A failed read never shows old values.
export function useShop() {
  const [store, setStore] = useState<Store>()
  const [products, setProducts] = useState<Product[]>()
  const [failed, setFailed] = useState(false)
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let current = true
    setFailed(false)
    Promise.all([request('staffStore', undefined), request('staffProducts', undefined)])
      .then(([store, menu]) => {
        if (!current) return
        setStore(store)
        setProducts(menu.items)
      })
      .catch(() => {
        if (!current) return
        setStore(undefined)
        setProducts(undefined)
        setFailed(true)
      })
    return () => {
      current = false
    }
  }, [revision])
  const reload = () => setRevision((n) => n + 1)
  const waiting = failed ? (
    <p role="alert" className="panel">
      Data gerai belum bisa dimuat.{' '}
      <button type="button" className="back" onClick={reload}>
        Muat ulang
      </button>
    </p>
  ) : (
    <p role="status">Memuat data gerai…</p>
  )
  return { store, setStore, products, setProducts, reload, waiting }
}

export function Head({ title, note, children }: { title: string; note?: ReactNode; children?: ReactNode }) {
  return (
    <div className="dash-head">
      <div>
        <h1>{title}</h1>
        {note && <p>{note}</p>}
      </div>
      {children}
    </div>
  )
}

const longDay = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })

export function Schedule({ access }: { access: Access }) {
  const { store, setStore, products, reload, waiting } = useShop()
  return (
    <>
      <Head title="Jadwal dan kuota" note={store && 'Berlaku untuk ' + longDay.format(new Date(store.day)) + '.'}>
        <button className="back" disabled={access.busy} onClick={reload}>
          Muat ulang
        </button>
      </Head>
      {store && products ? (
        <ScheduleForm
          key={store.day + store.version}
          store={store}
          products={products}
          access={access}
          saved={setStore}
        />
      ) : (
        waiting
      )}
    </>
  )
}

// Quotas start from zero each day, so filling every box at once saves most of the typing.
function Fill({ prefix, label }: { prefix: string; label: string }) {
  const count = useRef<HTMLInputElement>(null)
  return (
    <div className="fill">
      <label>
        <span className="sr-only">{label}</span>
        <input ref={count} type="number" inputMode="numeric" min={0} max={10000} defaultValue={10} />
      </label>
      <button
        type="button"
        className="button outline"
        onClick={(event) => {
          if (!count.current!.reportValidity() || !count.current!.value) return
          const boxes = event.currentTarget.form!.querySelectorAll<HTMLInputElement>('[name^="' + prefix + '"]')
          for (const box of boxes) box.value = count.current!.value
        }}
      >
        Isi semua
      </button>
    </div>
  )
}

function ScheduleForm({
  store,
  products,
  access,
  saved,
}: {
  store: Store
  products: Product[]
  access: Access
  saved: (s: Store) => void
}) {
  const [opens, setOpens] = useState(store.opensAtMinute)
  const [closes, setCloses] = useState(store.closesAtMinute)
  const hours = store.hours.filter((h) => h.hour * 60 >= opens && h.hour * 60 < closes)
  return (
    <form
      className="stack"
      onSubmit={submit(access, async (fields) => {
        const next = await request(
          'editStore',
          {
            opensAtMinute: opens,
            closesAtMinute: closes,
            prepMinutes: amount(fields, 'prepMinutes'),
            plan: {
              day: store.day,
              hours: hours.map(({ hour }) => ({ hour, capacity: amount(fields, 'hour-' + hour) })),
              limits: store.limits.map(({ slug }) => ({ slug, capacity: amount(fields, 'limit-' + slug) })),
            },
          },
          access.session,
          undefined,
          store.version,
        )
        saved(next)
        access.setNotice('Jadwal tersimpan.')
      })}
    >
      <section className="panel">
        <h2>Jam buka</h2>
        <div className="grid-fields">
          <label>
            Buka (WITA)
            <select value={opens} onChange={(e) => setOpens(Number(e.target.value))}>
              {store.hours.map(({ hour }) => (
                <option key={hour} value={hour * 60}>
                  {hourLabel(hour * 60)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Tutup (WITA)
            <select value={closes} onChange={(e) => setCloses(Number(e.target.value))}>
              {store.hours.map(({ hour }) => (
                <option key={hour} value={(hour + 1) * 60}>
                  {hourLabel((hour + 1) * 60)}
                </option>
              ))}
            </select>
          </label>
          <Amount name="prepMinutes" label="Persiapan (menit)" value={store.prepMinutes} min={1} max={120} />
        </div>
        {opens >= closes && (
          <p role="alert" className="error">
            Pilih jam tutup setelah jam buka.
          </p>
        )}
      </section>
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Kuota dapur per jam</h2>
            <p>Jumlah pizza yang bisa mulai dibuat tiap jam. Nol berarti jam itu ditutup.</p>
          </div>
          <Fill prefix="hour-" label="Kuota untuk semua jam" />
        </div>
        <div className="grid-fields small">
          {hours.map(({ hour, capacity }) => (
            <Amount
              key={hour}
              label={hourLabel(hour * 60)}
              name={'hour-' + hour}
              value={capacity}
              max={10000}
            />
          ))}
        </div>
      </section>
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Batas per pizza</h2>
            <p>Jumlah yang bisa dijual hari ini. Setelah habis, situs menandainya “Habis”.</p>
          </div>
          <Fill prefix="limit-" label="Batas untuk semua pizza" />
        </div>
        <div className="grid-fields">
          {store.limits.map(({ slug, capacity }) => (
            <Amount
              key={slug}
              name={'limit-' + slug}
              label={products.find((p) => p.slug === slug)?.name ?? slug}
              value={capacity}
              max={10000}
            />
          ))}
        </div>
      </section>
      <div className="savebar">
        <Button type="submit" disabled={access.busy || opens >= closes}>
          Simpan jadwal
        </Button>
      </div>
    </form>
  )
}

export function Areas({ access }: { access: Access }) {
  const { store, setStore, waiting } = useShop()
  return (
    <>
      <Head title="Area antar" note="Ongkir dan perkiraan waktu yang tampil di keranjang pelanggan." />
      {store ? (
        <div className="stack">
          {store.zones.map((z) => (
            <form
              key={z.code + z.version}
              className="panel area-row"
              aria-label={z.name}
              onSubmit={submit(access, async (fields) => {
                const next = await request(
                  'editZone',
                  {
                    active: fields.has('active'),
                    fee: amount(fields, 'fee'),
                    minMinutes: amount(fields, 'minMinutes'),
                    maxMinutes: amount(fields, 'maxMinutes'),
                  },
                  access.session,
                  z.code,
                  z.version,
                )
                setStore((old) => old && { ...old, zones: old.zones.map((o) => (o.code === z.code ? next : o)) })
                access.setNotice('Area ' + z.name + ' tersimpan.')
              })}
            >
              <div>
                <h2>{z.name}</h2>
                <Switch name="active" value={z.active} label="Terima pengantaran" />
              </div>
              <Amount name="fee" value={z.fee} label="Ongkir" unit="Rp" />
              <Amount name="minMinutes" value={z.minMinutes} label="Menit tercepat" min={1} max={180} />
              <Amount name="maxMinutes" value={z.maxMinutes} label="Menit terlama" min={1} max={180} />
              <button className="button outline" disabled={access.busy} aria-label={'Simpan ' + z.name}>
                Simpan
              </button>
            </form>
          ))}
        </div>
      ) : (
        waiting
      )}
    </>
  )
}
