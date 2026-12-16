import { useMenu } from './Menu'
import { useEffect, useState, type ReactNode, type SubmitEvent } from 'react'
import { Link } from 'react-router-dom'
import { Seal } from './brand'
import { Button } from './motion'
import { staffSite, request, useAccess, useLetter, type Access, type Address, type Profile } from './access'

export function AccessLayout({
  title,
  access,
  children,
  intro,
  signedIn = false,
}: {
  title: string
  access: Access
  children: ReactNode
  intro?: string
  signedIn?: boolean
}) {
  return (
    <div className={'shop wrap access' + (signedIn ? ' signed-in' : '')}>
      <div className="access-intro">
        <h1 className="page-title">{title}</h1>
        {intro && <p>{intro}</p>}
        {!staffSite && (
          <Link className="back mt-3" to="/pesanan">
            Riwayat pesanan →
          </Link>
        )}
        {!signedIn && (
          <div className="access-art" aria-hidden="true">
            <img src="/img/small/pizza-matah.webp" width="640" height="640" alt="" />
            <Seal />
          </div>
        )}
      </div>
      <div className="access-body" aria-busy={access.busy}>
        <div aria-live="polite" className="access-notice">
          {access.notice}
        </div>
        {access.error && (
          <p className="error" role="alert">
            {access.error}
          </p>
        )}
        {access.session ? (
          children
        ) : access.error ? (
          <button className="button outline" onClick={access.refresh}>
            Coba lagi
          </button>
        ) : (
          <p role="status">Membuka sesi…</p>
        )}
      </div>
    </div>
  )
}

export function Password({ fresh = false }: { fresh?: boolean }) {
  return (
    <label>
      Kata sandi
      <input
        type="password"
        name="password"
        autoComplete={fresh ? 'new-password' : 'current-password'}
        minLength={15}
        maxLength={128}
        required
        aria-describedby="password-hint"
      />
      <small id="password-hint">Gunakan 15–128 karakter.</small>
    </label>
  )
}

export function submit(access: Access, action: (data: FormData) => Promise<void>) {
  return (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    void access.run(() => action(fields))
  }
}

const modes = {
  login: ['Masuk ke BARA', 'Masuk', 'Simpan alamat dan gunakan lagi saat memesan.'],
  register: ['Buat akun', 'Daftar', 'Kami akan mengirim tautan untuk memastikan email ini milikmu.'],
  forgot: ['Lupa sandi?', 'Kirim tautan', 'Masukkan email akunmu. Tautan berlaku 15 menit.'],
  verify: ['Verifikasi email', 'Verifikasi', 'Masukkan sandi yang kamu buat saat mendaftar.'],
  reset: ['Sandi baru', 'Simpan sandi', 'Setelah sandi berubah, masuk kembali di tiap perangkat.'],
}
export default function Account() {
  const access = useAccess()
  const { letter, clear } = useLetter()
  const { session, setNotice, setError, busy } = access
  const [form, setForm] = useState<'login' | 'register' | 'forgot'>('login')
  const mode = letter?.kind === 'verify' || letter?.kind === 'reset' ? letter.kind : form
  const [title, label, intro] = modes[mode]
  const fromCart = new URLSearchParams(location.search).has('checkout')
  function show(next: typeof form, message = '') {
    clear()
    setError('')
    setNotice(message)
    setForm(next)
  }
  async function send(fields: FormData) {
    const email = String(fields.get('email') ?? '').trim()
    const password = String(fields.get('password') ?? '')
    if (mode === 'register' || mode === 'forgot') {
      if (mode === 'register') await request('register', { email, password }, session)
      else await request('reset', { email }, session)
      show('login', 'Cek kotak surat lokal. Jika email memenuhi syarat, tautan sudah dikirim.')
    } else if (letter) {
      const input = { token: letter.token, password }
      if (mode === 'verify') await request('verify', input, session)
      else await request('recover', input, session)
      await access.refresh()
      show(
        'login',
        mode === 'verify' ? 'Email terverifikasi. Silakan masuk.' : 'Sandi tersimpan. Silakan masuk.',
      )
    } else {
      access.replace(await request('login', { email, password }, session))
    }
  }
  if (session?.actor.role === 'CUSTOMER' && !letter) {
    return <AccountDetails key={session.actor.id} access={access} fromCart={fromCart} />
  }
  return (
    <AccessLayout title={title} access={access} intro={intro}>
      {letter && session?.actor.role === 'CUSTOMER' && (
        <p>Melanjutkan akan mengakhiri sesi akun yang sedang terbuka di browser ini.</p>
      )}
      <form key={mode} className="fields" onSubmit={submit(access, send)}>
        {!letter && (
          <label>
            Email
            <input required type="email" name="email" autoComplete="username" maxLength={254} />
          </label>
        )}
        {mode !== 'forgot' && <Password fresh={mode === 'register' || mode === 'reset'} />}
        <Button type="submit" disabled={busy}>
          {label}
        </Button>
      </form>
      <div className="access-actions">
        {mode === 'login' ? (
          <>
            <button onClick={() => show('register')} disabled={busy}>
              Buat akun
            </button>
            <button onClick={() => show('forgot')} disabled={busy}>
              Lupa sandi?
            </button>
          </>
        ) : (
          <button onClick={() => show('login')} disabled={busy}>
            Kembali ke halaman masuk
          </button>
        )}
      </div>
      <Link className="back" to={fromCart ? '/checkout' : '/#menu'}>
        Lanjut sebagai tamu →
      </Link>
    </AccessLayout>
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
    <AccessLayout access={access} title="Akun saya" intro={profile?.email} signedIn>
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
    </AccessLayout>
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
