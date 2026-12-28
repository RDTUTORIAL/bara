import { useEffect, useRef, useState, type DragEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { Input } from '../apps/api/src/access/contracts'
import { AccessError, request, uploadPhoto, type Access } from './access'
import { submit } from './Account'
import { Icon } from './Icons'
import { productThumb } from './Menu'
import { Button } from './motion'
import { pantry, rupiah } from './order'
import { amount, Amount, Head, Switch, useShop, type Product } from './Shift'

type NewPizza = Input<'createProduct'>
const labels = ['Vegetarian', 'Pedas', 'Tanpa tomat'] as const
const limit = 12
const price = (p: Product, size: number) => p.variants.find((v) => v.sizeCm === size)?.price

export function ProductList({ access }: { access: Access }) {
  const { store, products, setProducts, waiting, reload } = useShop()
  const pizzas = products?.filter((p) => p.slug !== 'racik').length ?? 0
  const toggle = (p: Product) =>
    access.run(async () => {
      try {
        const next = await request('editProduct', { active: !p.active }, access.session, p.slug, p.version)
        setProducts((old) => old?.map((o) => (o.slug === p.slug ? next : o)))
        access.setNotice(p.name + (next.active ? ' dijual lagi.' : ' ditandai habis.'))
      } catch (e) {
        if (e instanceof AccessError && e.status === 412) reload()
        throw e
      }
    })
  return (
    <>
      <Head title="Menu" note={products && pizzas + ' dari ' + limit + ' pizza, ditambah pizza racikan.'}>
        {pizzas < limit && (
          <Link className="button" to="/staf/menu/baru">
            <Icon name="plus" size={18} />
            Tambah pizza
          </Link>
        )}
      </Head>
      {store && products ? (
        <div className="panel table-panel">
          <table className="products">
            <thead>
              <tr>
                <th>Pizza</th>
                <th className="num">28 cm</th>
                <th className="num">33 cm</th>
                <th className="num">Kuota hari ini</th>
                <th>Dijual</th>
                <th>
                  <span className="sr-only">Tindakan</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const quota = store.limits.find((l) => l.slug === p.slug)?.capacity ?? 0
                const large = price(p, 33)
                return (
                  <tr key={p.slug}>
                    <th scope="row">
                      <Link to={'/staf/menu/' + p.slug}>
                        <img src={productThumb(p.image)} width="256" height="256" alt="" />
                        <span>
                          {p.name}
                          <small>{p.ingredients || 'Pelanggan memilih sendiri dasar, keju dan topping.'}</small>
                        </span>
                      </Link>
                    </th>
                    <td className="num" data-label="28 cm">
                      {rupiah(price(p, 28) ?? 0)}
                    </td>
                    <td className="num" data-label="33 cm">
                      {large ? rupiah(large) : '–'}
                    </td>
                    <td className="num" data-label="Kuota">
                      {quota || <Link to="/staf/jadwal">Isi kuota</Link>}
                    </td>
                    <td>
                      <label className="switch bare">
                        <input
                          type="checkbox"
                          role="switch"
                          aria-label={p.name + ' dijual'}
                          checked={p.active}
                          disabled={access.busy}
                          onChange={() => void toggle(p)}
                        />
                      </label>
                    </td>
                    <td>
                      <Link className="edit" to={'/staf/menu/' + p.slug} aria-label={'Ubah ' + p.name}>
                        Ubah
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        waiting
      )}
    </>
  )
}

type Picked = { id?: string; src?: string; busy?: boolean; error?: string }
function Photo({ access, value, change }: { access: Access; value: Picked; change: (p: Picked) => void }) {
  const [over, setOver] = useState(false)
  const ticket = useRef(0)
  const local = useRef('')
  useEffect(
    () => () => {
      ticket.current++
      URL.revokeObjectURL(local.current)
    },
    [],
  )
  async function pick(file?: File) {
    if (!file) return
    const mine = ++ticket.current
    const problem = !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
      ? 'Gunakan foto JPG, PNG atau WebP.'
      : file.size > 10 * 1024 * 1024
        ? 'Ukuran foto maksimal 10 MB.'
        : ''
    if (problem) {
      change({ ...value, busy: false, error: problem })
      return
    }
    URL.revokeObjectURL(local.current)
    local.current = URL.createObjectURL(file)
    change({ id: value.id, src: local.current, busy: true })
    try {
      const saved = await uploadPhoto(file, access.session)
      if (mine === ticket.current) change({ id: saved.id, src: productThumb(saved.url).replace('-thumb', '-small') })
    } catch (e) {
      if (mine === ticket.current)
        change({
          ...value,
          busy: false,
          error: e instanceof AccessError ? e.message : 'Foto belum terunggah. Periksa koneksi dan coba lagi.',
        })
    }
  }
  return (
    <div
      className={'photo' + (over ? ' over' : '')}
      onDragOver={(e: DragEvent) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e: DragEvent) => {
        e.preventDefault()
        setOver(false)
        void pick(e.dataTransfer.files[0])
      }}
    >
      <div className="photo-plate" aria-busy={value.busy}>
        {value.src ? <img src={value.src} alt="Pratinjau foto pizza" /> : <Icon name="image" size={36} />}
      </div>
      <div>
        <label className="button outline">
          {value.busy ? 'Mengunggah…' : value.src ? 'Ganti foto' : 'Pilih foto'}
          <input
            type="file"
            name="photo"
            className="sr-only"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              void pick(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </label>
        <p>Foto dari atas, pizza di tengah. JPG, PNG atau WebP, minimal 600 piksel, maksimal 10 MB.</p>
        <p>Foto tanpa latar transparan dipotong bulat otomatis.</p>
        {value.error && (
          <p role="alert" className="error">
            {value.error}
          </p>
        )}
      </div>
    </div>
  )
}

// Ask before a link or a closed tab throws away typing.
function useUnsaved() {
  const [dirty, setDirty] = useState(false)
  useEffect(() => {
    if (!dirty) return
    const leave = (event: BeforeUnloadEvent) => event.preventDefault()
    function click(event: MouseEvent) {
      const link = (event.target as Element).closest?.('a[href]')
      if (!link || link.getAttribute('target') || confirm('Buang perubahan yang belum disimpan?')) return
      event.preventDefault()
      event.stopPropagation()
    }
    window.addEventListener('beforeunload', leave)
    document.addEventListener('click', click, true)
    return () => {
      window.removeEventListener('beforeunload', leave)
      document.removeEventListener('click', click, true)
    }
  }, [dirty])
  return [dirty, setDirty] as const
}

function Checks({
  name,
  legend,
  options,
  value,
  hint,
}: {
  name: string
  legend: string
  hint: string
  options: readonly (readonly [string, string])[]
  value: string[]
}) {
  return (
    <fieldset className="panel checks">
      <legend>{legend}</legend>
      <p>{hint}</p>
      {options.map(([id, label]) => (
        <label key={id}>
          <input type="checkbox" name={name} value={id} defaultChecked={value.includes(id)} />
          {label}
        </label>
      ))}
    </fieldset>
  )
}

const kinds = { extra: 'Tambahan', base: 'Dasar', cheese: 'Keju', topping: 'Topping' }

export function ProductEditor({ access }: { access: Access }) {
  const { slug } = useParams()
  const { products, setProducts, waiting, reload } = useShop()
  const product = products?.find((p) => p.slug === slug)
  if (!products) return waiting
  if (slug && !product)
    return (
      <>
        <Head title="Pizza tidak ditemukan" note="Mungkin sudah dihapus dari menu." />
        <Link className="button outline" to="/staf/menu">
          Kembali ke menu
        </Link>
      </>
    )
  return (
    <ProductForm
      key={product?.version ?? 'new'}
      product={product}
      last={products.filter((p) => p.slug !== 'racik').length < 2}
      access={access}
      reload={reload}
      saved={(next) => setProducts((old) => old?.map((o) => (o.slug === next.slug ? next : o)))}
    />
  )
}

function ProductForm({
  product,
  last,
  access,
  saved,
  reload,
}: {
  product?: Product
  last: boolean
  access: Access
  saved: (p: Product) => void
  reload: () => void
}) {
  const navigate = useNavigate()
  const [photo, setPhoto] = useState<Picked>({
    src: product && productThumb(product.image).replace('-thumb', '-small').replace('/thumb/', '/small/'),
  })
  const [dirty, setDirty] = useUnsaved()
  const [removing, setRemoving] = useState(false)
  const recipe = product?.slug === 'racik'
  const { busy, session } = access
  const groups = Object.entries(kinds)
    .map(([kind, title]) => ({ title, list: product?.options.filter((o) => o.kind === kind) ?? [] }))
    .filter((g) => g.list.length)
  async function save(fields: FormData) {
    const details = {
      name: String(fields.get('name') ?? '').trim(),
      ingredients: String(fields.get('ingredients') ?? '').trim(),
      filters: fields.getAll('filters') as NewPizza['filters'],
      origins: fields.getAll('origins') as NewPizza['origins'],
    }
    const variants = ([28, 33] as const)
      .filter((sizeCm) => !product || price(product, sizeCm) !== undefined)
      .map((sizeCm) => ({ sizeCm, price: amount(fields, 'price-' + sizeCm) }))
    if (!product) {
      if (!photo.id) {
        setPhoto({ ...photo, error: 'Tambahkan foto pizza dulu.' })
        document.querySelector<HTMLElement>('[name=photo]')?.focus()
        return
      }
      const next = await request(
        'createProduct',
        { ...details, image: photo.id, active: fields.has('active'), variants, capacity: amount(fields, 'capacity') },
        session,
      )
      setDirty(false)
      access.setNotice(next.name + ' masuk menu.')
      navigate('/staf/menu')
      return
    }
    const next = await request(
      'editProduct',
      {
        ...(!recipe && { ...details, ...(photo.id && { image: photo.id }) }),
        active: fields.has('active'),
        variants,
        ...(product.options.length > 0 && {
          options: product.options.map(({ kind, code }) => ({
            kind,
            code,
            price: amount(fields, kind + '-' + code),
            available: fields.has('on-' + kind + '-' + code),
          })),
        }),
      },
      session,
      product.slug,
      product.version,
    )
    setDirty(false)
    saved(next)
    access.setNotice(next.name + ' tersimpan.')
  }
  async function remove() {
    await request('removeProduct', undefined, session, product!.slug, product!.version)
    setDirty(false)
    access.setNotice(product!.name + ' dihapus dari menu.')
    navigate('/staf/menu')
  }
  return (
    <>
      <Link className="back" to="/staf/menu">
        <Icon name="arrow" size={18} className="rotate-180" />
        Menu
      </Link>
      <Head title={product?.name ?? 'Tambah pizza'} />
      <form className="editor" onChange={() => setDirty(true)} onSubmit={submit(access, save)}>
        <div className="stack">
          {!recipe && (
            <section className="panel">
              <h2>Foto dan keterangan</h2>
              <Photo
                access={access}
                value={photo}
                change={(next) => {
                  setPhoto(next)
                  setDirty(true)
                }}
              />
              <label>
                Nama pizza
                <input
                  name="name"
                  required
                  minLength={2}
                  maxLength={28}
                  defaultValue={product?.name}
                  autoComplete="off"
                  placeholder="Jamur Kintamani"
                />
              </label>
              <label>
                Bahan
                <textarea
                  name="ingredients"
                  required
                  minLength={8}
                  maxLength={140}
                  rows={2}
                  defaultValue={product?.ingredients}
                  placeholder="Jamur, mozzarella, bawang putih, minyak zaitun"
                />
                <small>Pisahkan dengan koma. Tampil di bawah nama pizza.</small>
              </label>
            </section>
          )}
          <section className="panel">
            <h2>Harga</h2>
            <div className="grid-fields">
              {[28, 33].map(
                (size) =>
                  (!product || price(product, size) !== undefined) && (
                    <Amount
                      key={size}
                      name={'price-' + size}
                      label={(size === 28 ? 'Reguler ' : 'Besar ') + size + ' cm'}
                      unit="Rp"
                      value={product && price(product, size)}
                      min={1}
                    />
                  ),
              )}
              {!product && (
                <Amount name="capacity" label="Kuota hari ini" value={10} max={10000} />
              )}
            </div>
          </section>
          {groups.map(({ title, list }) => (
            <section className="panel" key={title}>
              <h2>{title}</h2>
              <div className="options">
                {list.map((o) => (
                  <div key={o.code}>
                    <Amount name={o.kind + '-' + o.code} value={o.price} label={o.name} unit="Rp" />
                    <Switch name={'on-' + o.kind + '-' + o.code} value={o.available} label="Tersedia" />
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
        <aside className="stack">
          <section className="panel">
            <h2>Status</h2>
            <Switch name="active" value={product?.active ?? true} label="Dijual di situs" />
            <p>Kalau dimatikan, pizza tetap terlihat dengan tanda “Habis”.</p>
          </section>
          {!recipe && (
            <>
              <Checks
                name="filters"
                legend="Penyaring"
                hint="Dipakai tombol saring di menu."
                options={labels.map((l) => [l, l] as const)}
                value={product?.filters ?? []}
              />
              <Checks
                name="origins"
                legend="Bahan dari Bali"
                hint="Tampil sebagai asal bahan di halaman pizza."
                options={pantry.map((p) => [p.id, p.name] as const)}
                value={product?.origins ?? []}
              />
            </>
          )}
          {product && !recipe && (
            <section className="panel danger">
              <h2>Hapus pizza</h2>
              {last ? (
                <p>Ini pizza terakhir. Tambahkan pizza lain sebelum menghapusnya.</p>
              ) : !removing ? (
                <>
                  <p>Pizza hilang dari situs. Pesanan yang sudah masuk tidak berubah.</p>
                  <button type="button" className="button outline" onClick={() => setRemoving(true)}>
                    <Icon name="trash" size={18} />
                    Hapus {product.name}
                  </button>
                </>
              ) : (
                <div role="alert">
                  <p>Hapus {product.name} dari menu? Tindakan ini tidak bisa dibatalkan.</p>
                  <div className="row">
                    <button type="button" className="button" disabled={busy} onClick={() => access.run(remove)}>
                      Ya, hapus
                    </button>
                    <button type="button" className="back" onClick={() => setRemoving(false)}>
                      Batal
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}
        </aside>
        <div className="savebar">
          {access.error && product && (
            <button
              type="button"
              className="back"
              onClick={() => {
                access.setError('')
                setDirty(false)
                reload()
              }}
            >
              Muat data terbaru
            </button>
          )}
          <span role="status">{dirty ? 'Belum disimpan' : ''}</span>
          <Link className="back" to="/staf/menu">
            Batal
          </Link>
          <Button type="submit" disabled={busy || photo.busy}>
            {product ? 'Simpan ' + (recipe ? 'racikan' : product.name) : 'Tambah ke menu'}
          </Button>
        </div>
      </form>
    </>
  )
}
