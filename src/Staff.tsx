import { useEffect, useState } from 'react'
import { request, useAccess, type Access, type Member } from './access'
import { AccessLayout, Password, submit } from './Account'
import { Wordmark } from './brand'
import { Dashboard } from './Dashboard'
import { Dialog } from './Dialog'
import { Icon } from './Icons'
import { Button } from './motion'
import { Head } from './Shift'

type Role = Member['role']
export const roles = { OWNER: 'Pemilik', ADMIN: 'Admin', CASHIER: 'Kasir', KITCHEN: 'Dapur' }
const duties = {
  KITCHEN: ['flame', 'Memasak'],
  CASHIER: ['orders', 'Pesanan'],
  ADMIN: ['chart', 'Pesanan, menu, laporan'],
  OWNER: ['team', 'Semua, termasuk tim'],
} as const

export default function Staff() {
  const access = useAccess()
  const { session, busy } = access
  const role = session?.actor.role
  if (role && role in roles)
    return <Dashboard key={session.actor.id + '-' + role} access={access} role={role as Role} />
  return (
    <main className="staff" id="utama">
      <Wordmark className="staff-brand" />
      <AccessLayout title="Masuk staf" access={access}>
        <form
          className="fields"
          onSubmit={submit(access, async (data) => {
            const email = String(data.get('email')).trim()
            const password = String(data.get('password'))
            access.replace(await request('staffLogin', { email, password }, session))
          })}
        >
          <label>
            Email
            <input name="email" type="email" autoComplete="username" required maxLength={254} />
          </label>
          <Password />
          <Button type="submit" disabled={busy}>
            Masuk
          </Button>
          <a className="back" href="/">
            Buka situs pelanggan →
          </a>
        </form>
      </AccessLayout>
    </main>
  )
}

const initials = (name: string) =>
  name
    .split(/[\s@._-]+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

export function Members({ access }: { access: Access }) {
  const { session, busy, setNotice, setError } = access
  const [list, setList] = useState<Member[]>()
  const [reload, setReload] = useState(0)
  const [failed, setFailed] = useState(false)
  const [open, setOpen] = useState<'new' | Member>()
  const refresh = () => setReload((n) => n + 1)
  useEffect(() => {
    let current = true
    request('staffUsers', undefined)
      .then(({ items }) => {
        if (!current) return
        setList(items)
        setFailed(false)
      })
      .catch(() => {
        if (current) setFailed(true)
      })
    return () => {
      current = false
    }
  }, [reload])
  function show(next?: 'new' | Member) {
    setError('')
    setOpen(next)
  }
  const toggle = (item: Member) =>
    access.run(async () => {
      try {
        const next = await request('changeStaff', { active: !item.active }, session, item.id, item.version)
        setNotice((next.name || next.email) + (next.active ? ' bisa masuk lagi.' : ' dinonaktifkan.'))
      } finally {
        refresh()
      }
    })
  return (
    <>
      <Head title="Tim">
        <button className="button" onClick={() => show('new')}>
          <Icon name="plus" size={18} />
          Tambah akun
        </button>
      </Head>
      {failed && (
        <p role="alert" className="error">
          Daftar tim belum bisa dimuat.{' '}
          <button className="back" onClick={refresh}>
            Muat ulang
          </button>
        </p>
      )}
      <ul className="team">
        {list?.map((item) => {
          const self = item.id === session?.actor.id
          const name = item.name || item.email.split('@')[0]
          return (
            <li key={item.id} className={'panel' + (item.active ? '' : ' off')}>
              <span className={'avatar is-' + item.role.toLowerCase()} aria-hidden="true">
                {initials(name)}
              </span>
              <div>
                <h2>{name}</h2>
                <p>{item.email}</p>
              </div>
              <span className="role">
                <Icon name={duties[item.role][0]} size={16} />
                {roles[item.role]}
                {self && ' · Kamu'}
              </span>
              <label className="switch bare">
                <input
                  type="checkbox"
                  role="switch"
                  aria-label={name + ' aktif'}
                  checked={item.active}
                  disabled={busy || self}
                  onChange={() => void toggle(item)}
                />
              </label>
              <button className="icon-button" aria-label={'Ubah ' + name} onClick={() => show(item)}>
                <Icon name="edit" />
              </button>
            </li>
          )
        })}
      </ul>
      {open && (
        <Dialog title={open === 'new' ? 'Akun baru' : 'Ubah akun'} close={() => show()}>
          <MemberForm
            access={access}
            member={open === 'new' ? undefined : open}
            done={(message) => {
              setNotice(message)
              setOpen(undefined)
              refresh()
            }}
          />
        </Dialog>
      )}
    </>
  )
}

function MemberForm({
  access,
  member,
  done,
}: {
  access: Access
  member?: Member
  done: (message: string) => void
}) {
  const { session, busy, error } = access
  const self = member?.id === session?.actor.id
  const [visible, setVisible] = useState(!member)
  const [removing, setRemoving] = useState(false)
  return (
    <form
      className="fields"
      onSubmit={submit(access, async (data) => {
        const name = String(data.get('name')).trim()
        const email = String(data.get('email')).trim()
        const role = data.get('role') as Role
        const password = String(data.get('password'))
        if (member)
          await request(
            'changeStaff',
            { name, email, role, ...(password && { password }) },
            session,
            member.id,
            member.version,
          )
        else await request('addStaff', { name, email, role, password }, session)
        done(member ? 'Akun ' + name + ' tersimpan.' : name + ' sudah bisa masuk.')
      })}
    >
      <label>
        Nama
        <input name="name" required minLength={2} maxLength={80} autoComplete="off" defaultValue={member?.name} />
      </label>
      <label>
        Email
        <input name="email" type="email" required maxLength={254} autoComplete="off" defaultValue={member?.email} />
      </label>
      <label>
        {member ? 'Sandi baru' : 'Sandi'}
        <span className="reveal">
          <input
            name="password"
            type={visible ? 'text' : 'password'}
            required={!member}
            minLength={8}
            maxLength={128}
            autoComplete="new-password"
            placeholder={member ? 'Kosongkan jika tetap' : 'Minimal 8 karakter'}
          />
          <button
            type="button"
            className="icon-button"
            aria-label={visible ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
            aria-pressed={visible}
            onClick={() => setVisible(!visible)}
          >
            <Icon name="eye" />
          </button>
        </span>
      </label>
      <fieldset>
        <legend>Peran</legend>
        <div className="role-cards">
          {(Object.keys(duties) as Role[]).map((id) => (
            <label key={id}>
              <input type="radio" name="role" value={id} defaultChecked={id === (member?.role ?? 'CASHIER')} />
              <Icon name={duties[id][0]} size={24} />
              <b>{roles[id]}</b>
              <small>{duties[id][1]}</small>
            </label>
          ))}
        </div>
      </fieldset>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <button className="button" disabled={busy}>
        {member ? 'Simpan' : 'Buat akun'}
      </button>
      {member &&
        !self &&
        (removing ? (
          <button
            type="button"
            className="button dark"
            disabled={busy}
            onClick={() =>
              void access.run(async () => {
                await request('removeStaff', undefined, session, member.id)
                done('Akun ' + (member.name || member.email) + ' dihapus.')
              })
            }
          >
            <Icon name="trash" size={18} />
            Ya, hapus akun ini
          </button>
        ) : (
          <button type="button" className="back" onClick={() => setRemoving(true)}>
            Hapus akun
          </button>
        ))}
    </form>
  )
}
