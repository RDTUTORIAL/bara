import { useEffect, useState } from 'react'
import { request, type Access } from './access'
import { submit } from './Account'
import { Button } from './motion'
import { hourLabel } from './Menu'
import { rupiah } from './order'
import type { Output } from '../apps/api/src/access/contracts'

function Amount({
  name,
  value,
  label,
  min = 0,
  max = 10000000,
}: {
  name: string
  value: number
  label: string
  min?: number
  max?: number
}) {
  return (
    <label>
      {label}
      <input type="number" name={name} required min={min} max={max} step="1" defaultValue={value} />
    </label>
  )
}
function Toggle({ name, value, label }: { name: string; value: boolean; label: string }) {
  return (
    <label className="access-check">
      <input type="checkbox" name={name} defaultChecked={value} />
      {label}
    </label>
  )
}
const number = (fields: FormData, key: string) => Number(fields.get(key))
type Store = Output<'staffStore'>
type Product = Output<'editProduct'>

export function ManageMenu({ access }: { access: Access }) {
  const { session, busy, setNotice } = access
  const [store, setStore] = useState<Store>()
  const [products, setProducts] = useState<Product[]>([])
  const [revision, reload] = useState(0)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let current = true
    setFailed(false)
    setStore(undefined)
    Promise.all([request('staffStore', undefined), request('staffProducts', undefined)])
      .then(([store, menu]) => {
        if (!current) return
        setProducts(menu.items)
        setStore(store)
      })
      .catch(() => {
        if (current) setFailed(true)
      })
    return () => {
      current = false
    }
  }, [revision])
  const retry = (
    <button
      type="button"
      className="back"
      disabled={busy}
      onClick={() => {
        access.setError('')
        setNotice('')
        reload((x) => x + 1)
      }}
    >
      Muat ulang data
    </button>
  )
  if (!store)
    return (
      <section role="status">{failed ? <>Data gerai belum tersedia. {retry}</> : 'Memuat gerai…'}</section>
    )
  return (
    <section className="manage access-list">
      <h2>Gerai dan menu</h2>
      <p>
        {store.paused ? 'Layanan dijeda' : 'Layanan aktif'} · {hourLabel(store.opensAtMinute)} –{' '}
        {hourLabel(store.closesAtMinute)} WITA
      </p>
      <div className="access-actions">
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            access.run(async () => {
              const next = await request(
                'editStore',
                { paused: !store.paused },
                session,
                undefined,
                store.version,
              )
              setStore(next)
              setNotice(next.paused ? 'Layanan dijeda.' : 'Layanan dibuka.')
            })
          }
        >
          {store.paused ? 'Buka layanan' : 'Jeda layanan'}
        </button>
        {retry}
      </div>
      <details className="address-line">
        <summary>Jam dan kuota hari ini</summary>
        <Schedule key={store.day} store={store} products={products} access={access} saved={setStore} />
      </details>
      <h3>Pizza dan racikan</h3>
      <p className="desc">Harga per ukuran dan tambahan dalam rupiah. Matikan pilihan yang habis.</p>
      {products.map((p) => (
        <details key={p.slug} className="address-line">
          <summary>
            <span>{p.name}</span> <small>{p.active ? rupiah(p.variants[0].price) : 'Habis'}</small>
          </summary>
          <form
            className="fields"
            key={p.version}
            onSubmit={submit(access, async (fields) => {
              const updated = await request(
                'editProduct',
                {
                  active: fields.has('active'),
                  variants: p.variants.map(({ sizeCm }) => ({
                    sizeCm,
                    price: number(fields, p.slug + '-' + sizeCm),
                  })),
                  options: p.options.map(({ kind, code }) => ({
                    kind,
                    code,
                    price: number(fields, kind + '-' + code),
                    available: fields.has('on-' + kind + '-' + code),
                  })),
                },
                session,
                p.slug,
                p.version,
              )
              setProducts((old) => old.map((item) => (item.slug === p.slug ? updated : item)))
              setNotice(p.name + ' tersimpan.')
            })}
          >
            <Toggle label="Tersedia di menu" name="active" value={p.active} />
            <div className="manage-grid">
              {p.variants.map((v) => (
                <Amount
                  key={v.sizeCm}
                  name={p.slug + '-' + v.sizeCm}
                  label={v.sizeCm + ' cm'}
                  value={v.price}
                  min={1}
                />
              ))}
            </div>
            {p.options.map((o) => (
              <div className="manage-grid" key={o.kind + '-' + o.code}>
                <Amount name={o.kind + '-' + o.code} value={o.price} label={o.name} />
                <Toggle
                  label={o.name + ' tersedia'}
                  name={'on-' + o.kind + '-' + o.code}
                  value={o.available}
                />
              </div>
            ))}
            <Button type="submit" disabled={busy}>
              Simpan {p.name}
            </Button>
          </form>
        </details>
      ))}
      <h3>Area antar</h3>
      {store.zones.map((z) => (
        <details key={z.code} className="address-line">
          <summary>
            {z.name} <small>{z.active ? rupiah(z.fee) : 'Dijeda'}</small>
          </summary>
          <form
            className="fields"
            key={z.version}
            onSubmit={submit(access, async (fields) => {
              const next = await request(
                'editZone',
                {
                  active: fields.has('active'),
                  fee: number(fields, 'fee'),
                  minMinutes: number(fields, 'minMinutes'),
                  maxMinutes: number(fields, 'maxMinutes'),
                },
                session,
                z.code,
                z.version,
              )
              setStore({ ...store, zones: store.zones.map((zone) => (zone.code === z.code ? next : zone)) })
              setNotice('Area ' + z.name + ' tersimpan.')
            })}
          >
            <Toggle label="Terima pengantaran" name="active" value={z.active} />
            <Amount name="fee" value={z.fee} label="Ongkir (Rp)" />
            <div className="manage-grid">
              <Amount name="minMinutes" value={z.minMinutes} label="Menit tercepat" min={1} max={180} />
              <Amount name="maxMinutes" value={z.maxMinutes} label="Menit terlama" min={1} max={180} />
            </div>
            <Button type="submit" disabled={busy}>
              Simpan {z.name}
            </Button>
          </form>
        </details>
      ))}
    </section>
  )
}

function Schedule({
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
      className="fields"
      onSubmit={submit(access, async (fields) => {
        const next = await request(
          'editStore',
          {
            opensAtMinute: opens,
            closesAtMinute: closes,
            prepMinutes: number(fields, 'prepMinutes'),
            plan: {
              day: store.day,
              hours: hours.map(({ hour }) => ({ hour, capacity: number(fields, 'hour-' + hour) })),
              limits: store.limits.map(({ slug }) => ({ slug, capacity: number(fields, 'limit-' + slug) })),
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
      <div className="manage-grid">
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
      </div>
      <Amount name="prepMinutes" label="Persiapan (menit)" value={store.prepMinutes} min={1} max={120} />
      <p>Kuota {store.day} · Isi jumlah pizza. Nol berarti belum tersedia. Atur ulang setiap hari.</p>
      <strong>Mulai di dapur per jam</strong>
      <div className="manage-grid">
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
      <strong>Batas per menu hari ini</strong>
      <div className="manage-grid">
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
      {opens >= closes && <p role="alert">Pilih jam tutup setelah jam buka.</p>}
      <Button type="submit" disabled={access.busy || opens >= closes}>
        Simpan jadwal
      </Button>
    </form>
  )
}
