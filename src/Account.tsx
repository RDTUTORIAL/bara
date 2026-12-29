import { useMenu } from './Menu'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Email, Gate, Password, Status, submit, Wheel } from './Gate'
import { Icon } from './Icons'
import { Button } from './motion'
import { request, useAccess, type Access, type Address, type Profile } from './access'

const modes = {
  login: { title: 'Masuk ke BARA', tab: 'Masuk', label: 'Masuk' },
  register: { title: 'Buat akun', tab: 'Akun baru', label: 'Daftar' },
}
type Mode = keyof typeof modes
export default function Account() {
  const access = useAccess()
  const { session, setError, busy } = access
  const [mode, setMode] = useState<Mode>('login')
  const fromCart = new URLSearchParams(location.search).has('checkout')
  async function send(fields: FormData) {
    const email = String(fields.get('email')).trim()
    const password = String(fields.get('password'))
    access.replace(await request(mode, { email, password }, await access.ready()))
    setMode('login')
  }
  if (session?.actor.role === 'CUSTOMER') {
    return <AccountDetails key={session.actor.id} access={access} fromCart={fromCart} />
  }
  return (
    <Gate title={modes[mode].title} access={access} scene={<Wheel turned={mode === 'register'} />}>
      <fieldset className="gate-modes" disabled={busy}>
        <legend className="sr-only">Punya akun?</legend>
        {(Object.keys(modes) as Mode[]).map((id) => (
          <label key={id}>
            <input
              type="radio"
              name="mode"
              checked={mode === id}
              onChange={() => {
                setError('')
                setMode(id)
              }}
            />
            <span>{modes[id].tab}</span>
          </label>
        ))}
      </fieldset>
      <form className="gate-form" onSubmit={submit(access, send)}>
        <Email />
        <Password fresh={mode === 'register'} />
        <Button type="submit" disabled={busy}>
          {modes[mode].label}
        </Button>
      </form>
      <div className="gate-links">
        <Link to={fromCart ? '/checkout' : '/#menu'}>
          <Icon name="pizza" size={20} /> Lanjut sebagai tamu
        </Link>
        <Link to="/pesanan">
          <Icon name="orders" size={20} /> Riwayat pesanan
        </Link>
      </div>
    </Gate>
  )
}

function AccountDetails({ access, fromCart }: { access: Access; fromCart: boolean }) {
  const { busy, session, setNotice, refresh } = access
  const [profile, setProfile] = useState<Profile>()
  const [addresses, setAddresses] = useState<Address[]>([])
  const [editing, setEditing] = useState<Address>()
  const [retry, setRetry] = useState(0)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let open = true
    setFailed(false)
    Promise.all([request('me', undefined), request('addresses', undefined)])
      .then(([me, list]) => {
        if (!open) return
        setProfile(me)
        setAddresses(list.items)
      })
      .catch(() => {
        if (open) setFailed(true)
      })
    return () => {
      open = false
    }
  }, [retry])

  const { zones } = useMenu()
  async function saveProfile(fields: FormData) {
    const name = String(fields.get('name')).trim()
    const phone = String(fields.get('phone')).trim()
    const saved = await request('profile', { name, phone }, session)
    setProfile(saved)
    setNotice('Profil tersimpan.')
  }
  async function saveAddress(fields: FormData) {
    const data = {
      label: String(fields.get('label')),
      address: String(fields.get('address')),
      zone: String(fields.get('zone')),
    }
    const saved = editing
      ? await request('editAddress', data, session, editing.id)
      : await request('addAddress', data, session)
    setAddresses((old) =>
      editing ? old.map((item) => (item.id === saved.id ? saved : item)) : [...old, saved],
    )
    setEditing(undefined)
    setNotice('Alamat tersimpan.')
  }
  return (
    <div className="shop wrap access">
      <div className="access-intro">
        <h1 className="page-title">Akun saya</h1>
        {profile && <p>{profile.email}</p>}
        <Link className="back mt-3" to="/pesanan">
          Riwayat pesanan →
        </Link>
      </div>
      <div className="access-body" aria-busy={busy}>
        <Status access={access} />
      <div className="access-actions">
        <Link to={fromCart ? '/checkout?akun=1' : '/#menu'}>
          {fromCart ? 'Pakai data di checkout' : 'Pilih pizza'}
        </Link>
        <button
          disabled={busy}
          onClick={() =>
            access.run(async () => {
              await request('logout', undefined, session)
              await refresh()
            })
          }
        >
          Keluar
        </button>
      </div>
      {failed && (
        <button className="button outline" onClick={() => setRetry((v) => v + 1)}>
          Muat ulang profil
        </button>
      )}
      {profile && (
        <>
          <form className="fields" onSubmit={submit(access, saveProfile)}>
            <h2>Data diri</h2>
            <label>
              Nama lengkap
              <input
                name="name"
                autoComplete="name"
                required
                minLength={2}
                maxLength={80}
                defaultValue={profile.name}
              />
            </label>
            <label>
              No. HP
              <input
                name="phone"
                type="tel"
                autoComplete="tel"
                required
                maxLength={20}
                defaultValue={profile.phone}
              />
              <small>Contoh 0812 3456 7890</small>
            </label>
            <Button type="submit" disabled={busy}>
              Simpan profil
            </Button>
          </form>
          <section className="access-list">
            <h2>Alamat tersimpan</h2>
            {!addresses.length && <p>Belum ada alamat. Tambahkan tempat antar di bawah.</p>}
            {addresses.map((item) => (
              <div key={item.id} className="address-line">
                <strong>
                  {item.label} · {zones.find((zone) => zone.code === item.zone)?.name ?? item.zone}
                </strong>
                <p>{item.address}</p>
                <div className="access-actions">
                  <button
                    disabled={busy}
                    onClick={() => {
                      setEditing(item)
                      requestAnimationFrame(() =>
                        document.querySelector<HTMLInputElement>('[name="label"]')?.focus(),
                      )
                    }}
                  >
                    Ubah
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => {
                      if (confirm('Hapus alamat ini?'))
                        void access.run(async () => {
                          await request('removeAddress', undefined, session, item.id)
                          setAddresses((old) => old.filter((row) => row.id !== item.id))
                          if (editing?.id === item.id) setEditing(undefined)
                          setNotice('Alamat dihapus.')
                        })
                    }}
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ))}
          </section>
          <form
            key={editing?.id ?? addresses.length}
            className="fields"
            onSubmit={submit(access, saveAddress)}
          >
            <h2>{editing ? 'Ubah alamat' : 'Tambah alamat'}</h2>
            <label>
              Nama tempat
              <input
                name="label"
                placeholder="Rumah atau kantor"
                required
                maxLength={40}
                defaultValue={editing?.label}
              />
            </label>
            <label>
              Zona pengantaran
              <AddressZone initial={editing?.zone} />
            </label>
            <label>
              Alamat lengkap
              <textarea
                name="address"
                required
                minLength={8}
                maxLength={300}
                autoComplete="street-address"
                defaultValue={editing?.address}
              />
            </label>
            <Button type="submit" disabled={busy}>
              Simpan alamat
            </Button>
            {editing && (
              <button className="back" type="button" onClick={() => setEditing(undefined)}>
                Batal
              </button>
            )}
          </form>
        </>
      )}
      </div>
    </div>
  )
}

function AddressZone({ initial }: { initial?: string }) {
  const { zones } = useMenu()
  const [code, setCode] = useState(initial ?? zones[0]?.code ?? '')
  const selected = zones.some((z) => z.code === code) ? code : ''
  return (
    <select name="zone" required value={selected} onChange={(event) => setCode(event.target.value)}>
      {!selected && (
        <option value="" disabled>
          {zones.length ? 'Pilih area aktif' : 'Belum ada area aktif'}
        </option>
      )}
      {zones.map((zone) => (
        <option key={zone.code} value={zone.code}>
          {zone.name}
        </option>
      ))}
    </select>
  )
}
