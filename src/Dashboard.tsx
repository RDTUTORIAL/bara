import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { request, shopHome, type Access, type Member } from './access'
import { Wordmark } from './brand'
import { Finance } from './Finance'
import { Icon } from './Icons'
import { wita } from './Menu'
import { Operations, Report } from './Operations'
import { Overview } from './Overview'
import { ProductEditor, ProductList } from './Products'
import { Areas, Schedule } from './Shift'
import { Identity, Members, roles } from './Staff'
import './dashboard.css'

const links = [
  [
    ['', 'Ringkasan', 'home'],
    ['pesanan', 'Pesanan', 'orders'],
    ['dapur', 'Dapur', 'flame'],
  ],
  [
    ['menu', 'Menu', 'pizza'],
    ['jadwal', 'Jadwal dan kuota', 'clock'],
    ['area', 'Area antar', 'pin'],
  ],
  [
    ['pembayaran', 'Pembayaran', 'card'],
    ['laporan', 'Laporan', 'chart'],
    ['tim', 'Tim', 'team'],
  ],
] as const

function Toast({ access }: { access: Access }) {
  const { notice, error, setNotice, setError } = access
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 6000)
    return () => clearTimeout(timer)
  }, [notice])
  return (
    <div className="dash-toast">
      <div role="status">{notice && <p>{notice}</p>}</div>
      {error && (
        <p role="alert">
          {error}
          <button className="icon-button" aria-label="Tutup pesan" onClick={() => setError('')}>
            <Icon name="close" size={18} />
          </button>
        </p>
      )}
    </div>
  )
}

export function Dashboard({ access, role }: { access: Access; role: Member['role'] }) {
  const { session, busy } = access
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const main = useRef<HTMLElement>(null)
  const previous = useRef(pathname)
  const manager = role === 'OWNER' || role === 'ADMIN'
  useEffect(() => {
    if (previous.current === pathname) return
    previous.current = pathname
    setOpen(false)
    access.setError('')
    scrollTo(0, 0)
    main.current?.focus({ preventScroll: true })
  }, [pathname])
  const account = (
    <div className="dash-account">
      <p>
        <strong>{roles[role]}</strong>
        <small>Sesi sampai {wita(session!.expiresAt)} WITA</small>
      </p>
      <button
        disabled={busy}
        onClick={() =>
          access.run(async () => {
            await request('staffLogout', undefined, session)
            await access.refresh()
          })
        }
      >
        <Icon name="exit" size={18} />
        Keluar
      </button>
    </div>
  )
  if (!manager)
    return (
      <div className="dash solo">
        <header className="dash-top">
          <Wordmark />
          {account}
        </header>
        <main className="dash-main" id="utama">
          <Operations access={access} kitchen={role === 'KITCHEN'} />
        </main>
        <Toast access={access} />
      </div>
    )
  return (
    <div className="dash">
      <a className="skip" href="#utama">
        Langsung ke isi
      </a>
      <header
        className={'dash-side' + (open ? ' open' : '')}
        onKeyDown={(e) => {
          if (e.key !== 'Escape' || !open) return
          setOpen(false)
          toggle.current?.focus()
        }}
      >
        <div className="dash-brand">
          <Link to="/staf" aria-label="BARA, ringkasan">
            <Wordmark />
          </Link>
          <button
            ref={toggle}
            className="icon-button"
            aria-expanded={open}
            aria-controls="dash-nav"
            aria-label={open ? 'Tutup navigasi' : 'Buka navigasi'}
            onClick={() => setOpen(!open)}
          >
            <Icon name={open ? 'close' : 'menu'} />
          </button>
        </div>
        <nav id="dash-nav" aria-label="Navigasi gerai">
          {links.map((group) => (
            <ul key={group[0][0]}>
              {group.map(
                ([path, label, icon]) =>
                  (path !== 'tim' || role === 'OWNER') && (
                    <li key={path}>
                      <NavLink to={'/staf' + (path && '/' + path)} end={!path} onClick={() => setOpen(false)}>
                        <Icon name={icon} size={20} />
                        {label}
                      </NavLink>
                    </li>
                  ),
              )}
            </ul>
          ))}
          <a className="dash-shop" href={shopHome} target="_blank" rel="noreferrer">
            Lihat situs <Icon name="outside" size={16} />
          </a>
          {account}
        </nav>
      </header>
      <main className="dash-main" id="utama" ref={main} tabIndex={-1} aria-busy={busy}>
        <Routes>
          <Route path="/staf">
            <Route index element={<Overview access={access} />} />
            <Route path="pesanan" element={<Operations key="orders" access={access} />} />
            <Route path="dapur" element={<Operations key="kitchen" access={access} kitchen />} />
            <Route path="menu" element={<ProductList access={access} />} />
            <Route path="menu/baru" element={<ProductEditor key="new" access={access} />} />
            <Route path="menu/:slug" element={<ProductEditor key={pathname} access={access} />} />
            <Route path="jadwal" element={<Schedule access={access} />} />
            <Route path="area" element={<Areas access={access} />} />
            <Route
              path="pembayaran"
              element={
                <div className="split">
                  <Finance access={access} />
                  <aside>{role === 'OWNER' && <Identity access={access} />}</aside>
                </div>
              }
            />
            <Route path="laporan" element={<Report />} />
            {role === 'OWNER' && (
              <Route
                path="tim"
                element={
                  <>
                    <div className="dash-head">
                      <h1>Tim</h1>
                    </div>
                    <Members access={access} />
                  </>
                }
              />
            )}
          </Route>
          <Route path="*" element={<Navigate to="/staf" replace />} />
        </Routes>
      </main>
      <Toast access={access} />
    </div>
  )
}
