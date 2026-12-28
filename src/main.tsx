import { MenuProvider } from './Menu'
import { useReducedMotion } from './preference'
import { Sound, Embers } from './Atmosphere'
import { Wordmark } from './brand'
import { createRoot } from 'react-dom/client'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { BrowserRouter, Link, Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence, motion, MotionConfig, useMotionValueEvent, useScroll } from 'framer-motion'
import './base.css'
import { CartProvider, useCart } from './Cart'
import { Builder } from './Recipe'
import { Home } from './Home'
import { Checkout, Confirmation, Detail, NotFound } from './Shop'
import { Cursor, inOut, spring, ui } from './motion'
import { Icon } from './Icons'
import { nav } from './nav'

import { localAccess, useSignedIn, staffSite, wrongHost } from './access'
import './access.css'

const Orders = lazy(() => import('./Orders'))
const Account = lazy(() => import('./Account'))
const Staff = lazy(() => import('./Staff'))

const ordersRoute = (
  <Route
    path="/pesanan/:id?"
    element={
      <Suspense fallback={<p role="status">Membuka pesanan…</p>}>
        <Orders />
      </Suspense>
    }
  />
)

function Header() {
  const { items, open, show } = useCart()
  const count = items.reduce((n, l) => n + l.qty, 0)
  const [scrolled, setScrolled] = useState(scrollY > 80)
  const [menu, setMenu] = useState(false)
  const account = useSignedIn() ? 'Akun saya' : 'Masuk'
  const toggle = useRef<HTMLButtonElement>(null)
  const { scrollY: position } = useScroll()
  useMotionValueEvent(position, 'change', (v) => setScrolled(v > 80))
  const reduced = useReducedMotion()
  const location = useLocation()
  useEffect(() => {
    setMenu(false)
  }, [location, open])
  return (
    <header
      className={scrolled || menu || location.pathname !== '/' ? 'solid' : 'clear'}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          setMenu(false)
          toggle.current?.focus()
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setMenu(false)
      }}
    >
      <div className="wrap header-inner">
        <Link className="brand" to="/" aria-label="BARA, beranda">
          <Wordmark />
        </Link>
        <button
          className="hamburger icon-button"
          ref={toggle}
          onClick={() => setMenu(!menu)}
          aria-expanded={menu}
          aria-controls="navigation"
          aria-label={menu ? 'Tutup navigasi' : 'Buka navigasi'}
        >
          <Icon name={menu ? 'close' : 'menu'} />
        </button>
        <nav id="navigation" className={menu ? 'expanded' : ''} aria-label="Navigasi utama">
          {nav.map(([id, title]) => (
            <Link key={id} to={'/#' + id} onClick={() => setMenu(false)}>
              {title}
            </Link>
          ))}
          {localAccess && (
            <Link className="access-mobile" to="/akun">
              {account}
            </Link>
          )}
        </nav>
        <div className="header-actions">
          {localAccess && (
            <Link className="access-link" to="/akun">
              <Icon name="account" size={20} />
              <span>{account}</span>
            </Link>
          )}
          <Sound />
          <button
            className="cart-btn"
            data-cart
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => show(true)}
          >
            <Icon name="cart" size={20} />
            <span className="cart-label">Keranjang</span>
            <span aria-live="polite" aria-atomic="true">
              <span className="sr-only">Keranjang, jumlah pizza </span>
              <motion.span
                key={count}
                className="count"
                initial={{ scale: reduced ? 1 : 1.55 }}
                animate={{ scale: 1 }}
                transition={spring}
              >
                {count}
              </motion.span>
            </span>
          </button>
        </div>
      </div>
    </header>
  )
}

function App() {
  const location = useLocation()
  const reduced = useReducedMotion()
  const previous = useRef(location.pathname)
  const [wipe, setWipe] = useState('')
  useEffect(() => {
    if (previous.current !== location.pathname) {
      previous.current = location.pathname
      setWipe(location.key)
    }
  }, [location])
  return (
    <CartProvider>
      <a className="skip" href="#utama">
        Langsung ke isi
      </a>
      <Header />
      <main tabIndex={-1} id="utama">
        <AnimatePresence mode="popLayout">
          <motion.div
            data-route={location.pathname}
            key={location.pathname}
            exit={{ opacity: 0 }}
            transition={ui}
          >
            <Routes location={location}>
              <Route index element={<Home />} />
              <Route path="/menu/:slug" element={<Detail />} />
              <Route path="/racik" element={<Builder />} />
              {localAccess && (
                <Route
                  path="/akun"
                  element={
                    <Suspense fallback={<p role="status">Membuka akun…</p>}>
                      <Account />
                    </Suspense>
                  }
                />
              )}
              <Route path="/checkout" element={<Checkout key={location.search} />} />
              {localAccess ? ordersRoute : <Route path="/pesanan/:id" element={<Confirmation />} />}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </motion.div>
        </AnimatePresence>
      </main>
      {wipe && (
        <motion.div
          key={wipe}
          aria-hidden="true"
          className="wipe"
          initial={{ y: reduced ? 0 : '100%', opacity: 1 }}
          animate={reduced ? { opacity: 0 } : { y: ['100%', '0%', '-100%'] }}
          transition={{ duration: reduced ? 0.18 : 0.65, ease: inOut }}
          onAnimationComplete={() => setWipe('')}
        />
      )}
      <Cursor />
      <Embers />
    </CartProvider>
  )
}

if (staffSite) document.title = 'BARA · Staf'

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <MotionConfig reducedMotion="user">
      {wrongHost ? (
        <main>
          <h1>Alamat situs tidak sesuai</h1>
        </main>
      ) : staffSite ? (
        <Suspense fallback={<p role="status">Membuka sesi…</p>}>
          <Staff />
        </Suspense>
      ) : (
        <MenuProvider ordersRoute={ordersRoute}>
          <App />
        </MenuProvider>
      )}
    </MotionConfig>
  </BrowserRouter>,
)
