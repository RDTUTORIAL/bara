import { Operations } from './Operations'
import { Finance } from './Finance'
import { ManageMenu } from './ManageMenu'
import { useEffect, useState } from 'react'
import { request, useAccess, useLetter, type Access, type Member } from './access'
import { AccessLayout, Password, submit } from './Account'
import { Button } from './motion'
import { Wordmark } from './brand'

const roles = { OWNER: 'Pemilik', ADMIN: 'Admin', CASHIER: 'Kasir', KITCHEN: 'Dapur' }
function Credentials({ fresh = false }) {
  return (
    <>
      <Password fresh={fresh} />
      <label>
        Kode autentikator
        <input
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          required
          maxLength={6}
        />
        <small>Masukkan 6 angka terbaru dari aplikasi autentikator.</small>
      </label>
    </>
  )
}

export default function Staff() {
  const access = useAccess()
  const { letter, clear } = useLetter()
  const { session, busy } = access
  const invite = letter?.kind === 'invite'
  const role = session?.actor.role
  const member = role && role in roles && !invite
  const title = member ? roles[role as Member['role']] : invite ? 'Aktifkan akses staf' : 'Masuk staf'
  const intro = member
    ? 'Sesi aktif sampai ' +
      new Date(session.expiresAt).toLocaleTimeString('id-ID', {
        timeZone: 'Asia/Makassar',
        hour: '2-digit',
        minute: '2-digit',
      }) +
      ' WITA.'
    : invite
      ? 'Tambahkan kunci dari undangan ke aplikasi autentikator, lalu buat sandi.'
      : 'Gunakan email dari undangan gerai.'
  return (
    <main className="staff" id="utama">
      <Wordmark className="staff-brand" />
      <AccessLayout title={title} intro={intro} access={access} signedIn={!!member}>
        {!member ? (
          <form
            key={title}
            className="fields"
            onSubmit={submit(access, async (data) => {
              const credentials = { password: String(data.get('password')), code: String(data.get('code')) }
              access.replace(
                invite
                  ? await request('activate', { ...credentials, token: letter.token }, session)
                  : await request(
                      'staffLogin',
                      { ...credentials, email: String(data.get('email')).trim() },
                      session,
                    ),
              )
              clear()
            })}
          >
            {!invite && (
              <label>
                Email staf
                <input name="email" type="email" autoComplete="username" required maxLength={254} />
              </label>
            )}
            <Credentials fresh={invite} />
            <Button type="submit" disabled={busy}>
              {invite ? 'Aktifkan' : 'Masuk'}
            </Button>
            {invite && (
              <button type="button" className="back" onClick={clear}>
                Kembali ke halaman masuk
              </button>
            )}
          </form>
        ) : (
          <>
            <div className="access-actions">
              <button
                disabled={busy}
                onClick={() =>
                  access.run(async () => {
                    await request('staffLogout', undefined, session)
                    await access.refresh()
                  })
                }
              >
                Keluar
              </button>
            </div>
            <Operations key={session.actor.id + '-' + role} access={access} />
            {(role === 'OWNER' || role === 'ADMIN') && (
              <ManageMenu key={session.actor.id + '-store'} access={access} />
            )}
            {(role === 'OWNER' || role === 'ADMIN') && (
              <Finance key={session.actor.id + '-finance'} access={access} />
            )}
            {role === 'OWNER' && <Members key={session.actor.id} access={access} />}
          </>
        )}
      </AccessLayout>
    </main>
  )
}

function RoleSelect({ role }: { role: Member['role'] }) {
  return (
    <label>
      Peran
      <select name="role" defaultValue={role}>
        {Object.entries(roles).map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )
}

function Members({ access }: { access: Access }) {
  const { session, busy, setNotice } = access
  const [list, setList] = useState<Member[]>([])
  const [reload, setReload] = useState(0)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let open = true
    request('staffUsers', undefined)
      .then(({ items }) => {
        if (open) {
          setList(items)
          setFailed(false)
        }
      })
      .catch(() => {
        if (open) setFailed(true)
      })
    return () => {
      open = false
    }
  }, [reload])
  return (
    <>
      <form
        className="fields reauth"
        onSubmit={submit(access, async (data) => {
          await request(
            'reauth',
            { password: String(data.get('password')), code: String(data.get('code')) },
            session,
          )
          setNotice('Identitas dikonfirmasi untuk 5 menit.')
          document.querySelector<HTMLFormElement>('.staff .reauth')?.reset()
        })}
      >
        <h2>Konfirmasi identitas</h2>
        <p>
          Konfirmasi sebelum menyetujui pengembalian, menutup kasus dana, atau mengubah akses staf. Gunakan
          kode baru setiap kali.
        </p>
        <Credentials />
        <Button type="submit" disabled={busy}>
          Konfirmasi
        </Button>
      </form>
      <section className="access-list">
        <h2>Staf gerai</h2>
        {failed && <p role="alert">Daftar staf belum bisa dimuat.</p>}
        <button className="back" onClick={() => setReload((n) => n + 1)}>
          Muat ulang
        </button>
        {list.map((item) => (
          <details key={item.id + item.version} className="address-line">
            <summary>
              {item.email} · {roles[item.role]} ·{' '}
              {item.invited ? 'Diundang' : item.active ? 'Aktif' : 'Nonaktif'}
            </summary>
            <form
              className="fields"
              onSubmit={submit(access, async (data) => {
                const active = data.has('active')
                const role = data.get('role') as Member['role']
                if (!confirm('Simpan perubahan dan akhiri semua sesi staf ini?')) return
                await request(
                  'changeStaff',
                  {
                    role,
                    active,
                    reason: !active ? 'ACCESS_REVOKED' : item.active ? 'ROLE_CHANGE' : 'ACCESS_RESTORED',
                  },
                  session,
                  item.id,
                  item.version,
                )
                setNotice('Akses diperbarui. Sesi sebelumnya sudah dicabut.')
                await access.refresh()
                setReload((n) => n + 1)
              })}
            >
              <RoleSelect role={item.role} />
              <label className="access-check">
                <input type="checkbox" name="active" defaultChecked={item.active} /> Aktif
              </label>
              <Button type="submit" disabled={busy}>
                Simpan akses
              </Button>
            </form>
          </details>
        ))}
      </section>
      <form
        className="fields"
        onSubmit={submit(access, async (data) => {
          await request(
            'invite',
            { email: String(data.get('email')).trim(), role: data.get('role') as Member['role'] },
            session,
          )
          setNotice('Undangan tersedia di kotak surat lokal.')
          setReload((n) => n + 1)
        })}
      >
        <h2>Undang staf</h2>
        <label>
          Email
          <input name="email" type="email" required maxLength={254} />
        </label>
        <RoleSelect role="KITCHEN" />
        <Button type="submit" disabled={busy}>
          Buat undangan
        </Button>
      </form>
    </>
  )
}
