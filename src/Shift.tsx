import { useEffect, useState, type ReactNode } from 'react'
import { AccessError, request, type Access } from './access'
import { submit } from './Account'
import { Icon } from './Icons'
import { hourLabel, productThumb } from './Menu'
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
      <Head title="Jadwal" note={store && longDay.format(new Date(store.day))}>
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

type Quotas = Record<string, number>
function Quota({
  name,
  label,
  value,
  change,
}: {
  name: string
  label: string
  value: number
  change: (value: number) => void
}) {
  const step = (by: number) => change(Math.min(10000, Math.max(0, (value || 0) + by)))
  return (
    <span className="quota">
      <button type="button" aria-label={'Kurangi ' + label} disabled={!value} onClick={() => step(-1)}>
        <Icon name="minus" size={18} />
      </button>
      <input
        type="number"
        inputMode="numeric"
        name={name}
        aria-label={label}
        required
        min={0}
        max={10000}
        value={Number.isNaN(value) ? '' : value}
        onChange={(e) => change(e.target.valueAsNumber)}
      />
      <button type="button" aria-label={'Tambah ' + label} onClick={() => step(1)}>
        <Icon name="plus" size={18} />
      </button>
    </span>
  )
}

// Quotas start from zero each day, so one tap fills every box.
function Fill({ label, fill }: { label: string; fill: (value: number) => void }) {
  return (
    <div className="fill" role="group" aria-label={label}>
      <span>Isi semua</span>
      {[5, 10, 20].map((n) => (
        <button key={n} type="button" onClick={() => fill(n)}>
          {n}
        </button>
      ))}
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
  const [hourly, setHourly] = useState<Quotas>(() =>
    Object.fromEntries(store.hours.map((h) => [h.hour, h.capacity])),
  )
  const [limits, setLimits] = useState<Quotas>(() =>
    Object.fromEntries(store.limits.map((l) => [l.slug, l.capacity])),
  )
  const hours = store.hours.filter((h) => h.hour * 60 >= opens && h.hour * 60 < closes)
  const top = Math.max(1, ...hours.map(({ hour }) => hourly[hour] || 0))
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
              hours: hours.map(({ hour }) => ({ hour, capacity: hourly[hour] })),
              limits: store.limits.map(({ slug }) => ({ slug, capacity: limits[slug] })),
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
            Buka
            <select value={opens} onChange={(e) => setOpens(Number(e.target.value))}>
              {store.hours.map(({ hour }) => (
                <option key={hour} value={hour * 60}>
                  {hourLabel(hour * 60)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Tutup
            <select value={closes} onChange={(e) => setCloses(Number(e.target.value))}>
              {store.hours.map(({ hour }) => (
                <option key={hour} value={(hour + 1) * 60}>
                  {hourLabel((hour + 1) * 60)}
                </option>
              ))}
            </select>
          </label>
          <Amount name="prepMinutes" label="Menit persiapan" value={store.prepMinutes} min={1} max={120} />
        </div>
        {opens >= closes && (
          <p role="alert" className="error">
            Pilih jam tutup setelah jam buka.
          </p>
        )}
      </section>
      <section className="panel">
        <div className="panel-head">
          <h2>Pizza per jam</h2>
          <Fill
            label="Kuota untuk semua jam"
            fill={(n) => setHourly((old) => Object.fromEntries(Object.keys(old).map((k) => [k, n])))}
          />
        </div>
        <div className="hour-bars">
          {hours.map(({ hour }) => (
            <div key={hour}>
              <span className="hour-track" aria-hidden="true">
                <i style={{ height: ((hourly[hour] || 0) / top) * 100 + '%' }} />
              </span>
              <span>{hourLabel(hour * 60)}</span>
              <Quota
                name={'hour-' + hour}
                label={'kuota pukul ' + hourLabel(hour * 60)}
                value={hourly[hour]}
                change={(n) => setHourly((old) => ({ ...old, [hour]: n }))}
              />
            </div>
          ))}
        </div>
      </section>
      <section className="panel">
        <div className="panel-head">
          <h2>Kuota hari ini</h2>
          <Fill
            label="Kuota untuk semua pizza"
            fill={(n) => setLimits((old) => Object.fromEntries(Object.keys(old).map((k) => [k, n])))}
          />
        </div>
        <div className="stock">
          {store.limits.map(({ slug }) => {
            const pizza = products.find((p) => p.slug === slug)
            const name = pizza?.name ?? slug
            return (
              <div key={slug} className={limits[slug] ? '' : 'out'}>
                {pizza && <img src={productThumb(pizza.image)} width="256" height="256" alt="" />}
                <b>{name}</b>
                <Quota
                  name={'limit-' + slug}
                  label={'kuota ' + name}
                  value={limits[slug]}
                  change={(n) => setLimits((old) => ({ ...old, [slug]: n }))}
                />
              </div>
            )
          })}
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
      <Head title="Area antar" />
      {store ? (
        <div className="stack">
          {store.zones.map((z) => (
            <form
              key={z.code + z.version}
              className="panel area-row"
              aria-label={z.name}
              onSubmit={submit(access, async (fields) => {
                if (amount(fields, 'minMinutes') > amount(fields, 'maxMinutes'))
                  throw new AccessError(z.name + ': waktu tercepat melebihi waktu terlama.')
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
                <h2>
                  <Icon name="pin" size={18} />
                  {z.name}
                </h2>
                <Switch name="active" value={z.active} label="Aktif" />
              </div>
              <Amount name="fee" value={z.fee} label="Ongkir" unit="Rp" />
              <Amount name="minMinutes" value={z.minMinutes} label="Tercepat" unit="mnt" min={1} max={180} />
              <Amount name="maxMinutes" value={z.maxMinutes} label="Terlama" unit="mnt" min={1} max={180} />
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
