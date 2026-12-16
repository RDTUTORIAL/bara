import { useMenu } from './Menu'
import { useReducedMotion } from './preference'
import { useStage } from './scroll'
// Framer Motion owns UI and all 2D layers. ScrollTrigger only reports section progress.
import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useMotionValueEvent, useTransform } from 'framer-motion'
import { pantry } from './order'
import { Icon } from './Icons'
import { Seal, Wordmark } from './brand'
import { Words, out, ui } from './motion'
import { nav } from './nav'
import './origins.css'

// Equirectangular extent of map-bali.webp, in degrees. The pin tips and paths share these points.
const locations = pantry.map(({ lon, lat, ...item }) => ({
  ...item,
  x: ((lon - 114.36) / 1.4) * 100,
  y: ((-7.97 - lat) / 0.97) * 100,
}))

function MapCredits({ terrain = false }: { terrain?: boolean }) {
  return (
    <div className="map-credits">
      <span>OpenFreeMap · © OpenMapTiles · </span>
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
        © OpenStreetMap
      </a>
      {terrain && <span>Relief Mapzen · USGS</span>}
    </div>
  )
}

export function Pantry() {
  const [active, setActive] = useState(0)
  const current = locations[active]
  const layout = useRef<HTMLDivElement>(null)
  const [trail, setTrail] = useState('')
  useLayoutEffect(() => {
    const grid = layout.current!
    const map = grid.querySelector<HTMLElement>('.island')!
    const item = grid.querySelector<HTMLImageElement>('[data-origin][aria-pressed="true"] img')!
    function connect() {
      const island = map.getBoundingClientRect()
      const image = item.getBoundingClientRect()
      const side = image.x < island.x ? 1 : -1
      const x = image.x + image.width / 2 + side * item.clientWidth * 0.56 - island.x
      const y = image.y + image.height / 2 - island.y
      const endX = (island.width * current.x) / 100
      const endY = (island.height * current.y) / 100
      const bend = (endX - x) * 0.42
      setTrail(`M${x} ${y} C${x + bend} ${y - 48} ${endX - bend} ${endY + 48} ${endX} ${endY}`)
    }
    connect()
    const resize = new ResizeObserver(connect)
    resize.observe(grid)
    resize.observe(map)
    return () => resize.disconnect()
  }, [current])
  const reduced = useReducedMotion()
  const select = (i: number) => ({
    'aria-pressed': i === active,
    onMouseEnter: () => setActive(i),
    onFocus: () => setActive(i),
    onClick: () => setActive(i),
  })
  return (
    <section id="bahan" tabIndex={-1} className="origins bg-flour">
      <div className="wrap section">
        <h2>
          <Words>Adonan dan keju kami buat sendiri. Sisanya dari tanah Bali.</Words>
        </h2>
        <div className="origin-layout" ref={layout}>
          <div className="island">
            <img
              src="/img/map-bali.webp"
              alt="Peta topografi Bali dengan daerah asal bahan"
              width="2000"
              height="1400"
              loading="lazy"
            />
            <svg className="origin-trail" aria-hidden="true">
              <motion.path
                key={current.id}
                d={trail}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={ui}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeDasharray="5 5"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            {locations.map(({ id, name, x, y, origin }, i) => (
              <span className="source-point" key={id} style={{ left: x + '%', top: y + '%' }}>
                <motion.button
                  type="button"
                  data-pin={id}
                  {...select(i)}
                  aria-label={name + ', ' + origin}
                  initial={{ opacity: 0, y: reduced ? 0 : -36 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: reduced ? 0.2 : 0.65, delay: reduced ? 0 : 0.065 * i, ease: out }}
                >
                  <Icon name="pin" size={32} />
                </motion.button>
              </span>
            ))}
            <div className="origin-detail">
              <div className="origin-card" aria-live="polite">
                <AnimatePresence initial={false}>
                  <motion.div
                    key={current.id}
                    initial={{ opacity: 0, scale: reduced ? 1 : 0.86 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={ui}
                  >
                    <img
                      src={'/img/deli-' + current.id + '.webp'}
                      alt=""
                      width="600"
                      height="600"
                      loading="lazy"
                    />
                    <div>
                      <h3>{current.name}</h3>
                      <p>{current.origin}</p>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
              <MapCredits terrain />
            </div>
          </div>
          <ul>
            {pantry.map(({ id, name, origin }, i) => (
              <li key={id}>
                <button data-origin={id} {...select(i)}>
                  <img src={'/img/deli-' + id + '.webp'} width="600" height="600" alt="" loading="lazy" />
                  <strong className="display">{name}</strong>
                  <span>{origin}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="produce" aria-hidden="true">
        <div>
          {[0, 1].map((n) => (
            <div key={n}>
              {pantry.map(({ id }) => (
                <img
                  key={id}
                  src={'/img/deli-' + id + '.webp'}
                  width="600"
                  height="600"
                  loading="lazy"
                  alt=""
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function Visit() {
  const { hours, store } = useMenu()
  const reduced = useReducedMotion()
  const ref = useRef<HTMLElement>(null)
  const p = useStage(ref)
  const lid = useTransform(p, [0.08, 0.85], [92, 0])
  const backdrop = useTransform(p, [0.08, 0.47], [0, 1])
  const fade = useTransform(p, [0.06, 0.46], [1, 0])
  const [opened, setOpened] = useState(false)
  useMotionValueEvent(p, 'change', (v) => setOpened(v > 0.48))
  return (
    <section id="lokasi" ref={ref} className={reduced ? 'static-visit' : ''} tabIndex={-1}>
      <div className="visit-stage">
        <motion.div
          className="wrap visit"
          inert={!reduced && opened}
          style={reduced ? {} : { opacity: fade }}
        >
          <div>
            <h2>
              <Words>Duduk dekat tungku.</Words>
            </h2>
            <address>Canggu, Bali</address>
            <p>
              Setiap hari · {hours}
              {store?.paused ? ' · Layanan dijeda' : ''}
            </p>
            <Link className="button delivery" to="/#menu">
              <Icon name="chat" size={25} /> Pesan antar
            </Link>
          </div>
          <div className="location-block">
            <a
              className="location-map"
              href="https://www.google.com/maps/search/?api=1&query=Canggu%2C%20Kuta%20Utara%2C%20Bali"
              target="_blank"
              rel="noreferrer"
              aria-label="Buka peta Canggu di Google Maps (tab baru)"
            >
              <picture>
                <source media="(max-width: 560px)" srcSet="/img/small/map-canggu.webp" />
                <img
                  src="/img/map-canggu.webp"
                  width="1860"
                  height="1080"
                  loading="lazy"
                  alt="Canggu dan sekitarnya, dari Pererenan hingga Berawa"
                />
              </picture>
              <span>
                Buka peta <Icon name="outside" size={18} />
              </span>
            </a>
            <MapCredits />
          </div>
        </motion.div>
        {!reduced && !opened && (
          <button
            className="jump-menu"
            onClick={() => {
              window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })
              setOpened(true)
              requestAnimationFrame(() =>
                ref.current?.querySelector<HTMLAnchorElement>('footer a')?.focus({ preventScroll: true }),
              )
            }}
          >
            Buka tutup kotak
          </button>
        )}
        <motion.div
          className="footer-base"
          style={reduced ? {} : { opacity: backdrop }}
          inert={!reduced && !opened}
        >
          <motion.footer style={reduced ? {} : { rotateX: lid, transformPerspective: 1550 }}>
            <img
              className="kraft"
              src="/img/texture-kraft.webp"
              width="2000"
              height="2000"
              alt=""
              loading="lazy"
            />
            <div className="wrap">
              <div className="footer-print">
                <Seal />
                <p className="display">
                  Satu adonan.
                  <br />
                  Dipanggang di atas bara.
                </p>
                <div className="print-slip">
                  <Wordmark />
                  <span>Canggu · Bali</span>
                  <strong>Dari dapur</strong>
                  <span>Adonan · 48 jam</span>
                  <span>Tungku · ±450°C</span>
                  <span>Panggang · 90 detik</span>
                  <strong>Terima kasih!</strong>
                </div>
              </div>
              <div className="footer-links">
                <nav aria-label="Bagian halaman">
                  {nav.map(([id, label]) => (
                    <Link key={id} to={'/#' + id}>
                      {label}
                    </Link>
                  ))}
                  <Link className="min-w-11 justify-center" to="/#faq">
                    FAQ
                  </Link>
                </nav>
                <div>
                  <a href="https://www.instagram.com/" target="_blank" rel="noreferrer">
                    Instagram <Icon name="outside" size={16} />
                  </a>
                  <a href="https://www.tiktok.com/" target="_blank" rel="noreferrer">
                    TikTok <Icon name="outside" size={16} />
                  </a>
                </div>
              </div>
              <div className="footer-line">
                <span>© BARA Pizza Kayu Bakar</span>
                <Link to="/">
                  Kembali ke atas <Icon name="arrow" className="-rotate-90" size={16} />
                </Link>
              </div>
            </div>
          </motion.footer>
        </motion.div>
      </div>
    </section>
  )
}
