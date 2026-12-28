import { useMenu } from './Menu'
import { useReducedMotion } from './preference'
import { Rise, OvenClock } from './Atmosphere'
import { Depth } from './depth/Depth'
import { useStage } from './scroll'
// Framer Motion owns UI and all 2D layers. ScrollTrigger only reports section progress.
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion'
import { useCart } from './Cart'
import { Icon } from './Icons'
import { Button, Roll, out, spring, ui } from './motion'
import { line, pizzaSrc, rupiah, sizes, type Pizza } from './order'
import { Preparation, Packing } from './Story'
import { Pantry, Visit } from './Origins'
import './home.css'

function Props() {
  const x = useMotionValue(0),
    y = useMotionValue(0)
  const dx = useSpring(x, spring),
    dy = useSpring(y, spring)
  const { scrollY } = useScroll()
  const left = useTransform(scrollY, [0, 1000], [0, -170])
  const right = useTransform(scrollY, [0, 1000], [0, -290])
  const reduced = useReducedMotion()
  useEffect(() => {
    if (reduced || !matchMedia('(hover:hover) and (pointer:fine)').matches) return
    function move(e: PointerEvent) {
      x.set((e.clientX / innerWidth - 0.5) * 38)
      y.set((e.clientY / innerHeight - 0.5) * 30)
    }
    window.addEventListener('pointermove', move)
    return () => window.removeEventListener('pointermove', move)
  }, [x, y, reduced])
  return (
    <motion.div className="hero-props" style={reduced ? {} : { x: dx, y: dy }} aria-hidden="true">
      <motion.img
        style={reduced ? {} : { y: left, rotate: 22 }}
        className="prop left"
        src="/img/small/prop-basil-garlic.webp"
        width="800"
        height="800"
        alt=""
      />
      <motion.img
        style={reduced ? {} : { y: right, rotate: -32 }}
        className="prop right"
        src="/img/small/prop-chili-lime.webp"
        width="800"
        height="800"
        alt=""
      />
    </motion.div>
  )
}

const counts = 'Satu Dua Tiga Empat Lima Enam Tujuh Delapan Sembilan Sepuluh Sebelas Dua_belas'.split(' ')
const toned = ['margherita', 'matah', 'pedas', 'bianca']
// The first four keep their own colours. Later ones pick from three spare tones by name.
const tone = (slug: string) =>
  toned.includes(slug) ? slug : 'tone-' + ([...slug].reduce((n, c) => n + c.charCodeAt(0), 0) % 3)
const lengthOf = (name: string) => (name.length < 8 ? 'short' : name.length < 16 ? 'medium' : name.length < 20 ? 'long' : 'longest')

let entered = false
function Hero() {
  const [turned, setIndex] = useState(0)
  const { put, open } = useCart()
  const { pizzas, available } = useMenu()
  const index = turned % pizzas.length
  const { name, price, slug } = pizzas[index]
  const reduced = useReducedMotion()
  const [rising, setRising] = useState(() => !entered && !reduced && !location.hash)
  const [filter, setFilter] = useState('Semua')
  const soldOut = !available(line(slug))
  const visible = pizzas.filter((p) => filter === 'Semua' || p.filters.includes(filter))
  useEffect(() => {
    entered = true
  }, [])
  const leanX = useSpring(0, spring),
    leanY = useSpring(0, spring)
  const source = useRef<HTMLButtonElement>(null)
  const hero = useRef<HTMLElement>(null)
  const p = useStage(hero)
  const [stage, setStage] = useState<'hero' | 'moving' | 'menu'>('hero')
  const menu = stage === 'menu'
  const carousel = reduced || stage === 'hero'
  useMotionValueEvent(p, 'change', (v) => {
    setStage(v >= 0.69 ? 'menu' : v >= 0.32 ? 'moving' : 'hero')
    if (v > 0.05) setRising(false)
    if (v < 0.45) setFilter('Semua')
  })
  const fade = useTransform(p, [0, 0.32], [1, 0])
  const paper = useTransform(p, [0.15, 0.65], [0, 1])
  const plates = useTransform(p, [0.47, 0.85], [0, 1])
  const rise = useTransform(p, [0.25, 0.94], ['38%', '0%'])
  const travel = useTransform(p, [0, 0.78], [0, 1])
  const target = useMotionValue({ x: 0, y: 0, scale: 0.25 })
  const x = useTransform(() => target.get().x * travel.get())
  const y = useTransform(() => target.get().y * travel.get())
  const scale = useTransform(() => 1 + (target.get().scale - 1) * travel.get())
  const turn = useTransform(p, [0, 0.8], [0, 95])
  const dissolve = useTransform(p, [0.68, 0.8], [1, 0])
  useEffect(() => {
    if (reduced) return
    const el = hero.current!
    const measure = () => {
      const frame = el.querySelector<HTMLElement>('.pizza-frame')!
      const end = el.querySelector<HTMLElement>('[data-plate="' + slug + '"]')
      if (!end) return
      // A long menu scrolls sideways on phones. Bring the landing plate into view first.
      const list = el.querySelector<HTMLElement>('.menu-list')!
      const row = end.closest<HTMLElement>('.menu-row')!
      list.scrollLeft = row.offsetLeft - (list.clientWidth - row.offsetWidth) / 2
      // Offset coordinates stay local to the stage, even while transforms are in flight.
      function center(node: HTMLElement) {
        let x = node.offsetWidth / 2,
          y = node.offsetHeight / 2
        for (
          let n: HTMLElement | null = node;
          n && !n.classList.contains('hero-stage');
          n = n.offsetParent as HTMLElement | null
        ) {
          x += n.offsetLeft - (n.offsetParent === list ? list.scrollLeft : 0)
          y += n.offsetTop
        }
        return { x, y }
      }
      const a = center(frame),
        b = center(end)
      target.set({ x: b.x - a.x, y: b.y - a.y, scale: end.offsetWidth / frame.offsetWidth })
    }
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    observer.observe(el.querySelector('.menu-list')!)
    return () => observer.disconnect()
  }, [slug, reduced, target, filter])
  const swipe = useRef<[number, number] | null>(null)
  const swiped = useRef(false)
  const step = (direction: number) => {
    setRising(false)
    setIndex((i) => (i + direction + pizzas.length) % pizzas.length)
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        open ||
        !carousel ||
        (reduced && source.current!.getBoundingClientRect().bottom < 0) ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        (hero.current?.getBoundingClientRect().bottom ?? 0) < innerHeight * 0.35
      )
        return
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault()
        step(e.key === 'ArrowRight' ? 1 : -1)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [open, carousel, reduced])
  function order() {
    put(line(slug), source.current)
  }
  return (
    <section
      ref={hero}
      aria-label="Pilihan pizza"
      aria-roledescription="karusel"
      className={'hero' + (reduced ? ' static-hero' : '')}
    >
      <div id="menu" tabIndex={-1} />
      <div className="hero-stage">
        <div
          className="carousel"
          inert={!carousel}
          onTouchStart={(e) => {
            swiped.current = false
            swipe.current = [e.touches[0].clientX, e.touches[0].clientY]
          }}
          onTouchEnd={(e) => {
            if (!swipe.current) return
            const dx = e.changedTouches[0].clientX - swipe.current[0]
            const dy = e.changedTouches[0].clientY - swipe.current[1]
            if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) {
              step(dx < 0 ? 1 : -1)
              swiped.current = true
            }
            swipe.current = null
          }}
        >
          <AnimatePresence initial={false}>
            <motion.div
              key={slug}
              className={'hero-color ' + tone(slug)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduced ? 0.15 : 0.6 }}
            />
          </AnimatePresence>
          <motion.div className="paper" style={{ opacity: reduced ? 0 : paper }} />
          <motion.div className="hero-content" style={{ opacity: reduced ? 1 : fade }}>
            <Props />
            <div className="hero-heading">
              <p className="label hero-label">Pizza Kayu Bakar · Canggu, Bali</p>
              <h1 data-slug={slug} data-length={lengthOf(name)} aria-live="polite" aria-atomic="true">
                <Roll className="pizza-name" value={name}>
                  <span data-name>{name}</span>
                </Roll>
              </h1>
            </div>

            <div className={'orbit' + (pizzas.length > 5 ? ' dense' : '')}>
              {pizzas.map((pizza, i) => (
                <button
                  key={pizza.slug}
                  style={{ '--t': pizzas.length > 1 ? (2 * i) / (pizzas.length - 1) - 1 : 0 } as CSSProperties}
                  aria-pressed={i === index}
                  aria-label={pizza.name}
                  onClick={() => {
                    setRising(false)
                    setIndex(i)
                  }}
                >
                  <span>{pizza.name.split(' ')[0]}</span>
                </button>
              ))}
            </div>
          </motion.div>
          <motion.div
            className="pizza-frame"
            style={reduced ? {} : { x, y, scale, rotate: turn, opacity: dissolve }}
          >
            <motion.button
              style={reduced ? {} : { rotateX: leanX, rotateY: leanY, transformPerspective: 1550 }}
              onPointerMove={(e) => {
                if (e.pointerType !== 'mouse' || reduced) return
                const r = e.currentTarget.getBoundingClientRect()
                leanX.set(((e.clientY - r.y) / r.height - 0.5) * -7)
                leanY.set(((e.clientX - r.x) / r.width - 0.5) * 7)
              }}
              onPointerLeave={() => {
                leanX.set(0)
                leanY.set(0)
              }}
              className="hero-pizza"
              data-pizza
              disabled={soldOut}
              ref={source}
              type="button"
              aria-label={'Pesan pizza ' + name}
              onClick={() => {
                if (swiped.current) {
                  swiped.current = false
                  return
                }
                order()
              }}
            >
              <img
                className="hero-board"
                src="/img/small/method-board.webp"
                alt=""
                width="600"
                height="600"
              />
              <Depth kind="board" progress={p} />
              <AnimatePresence initial={false}>
                <motion.span
                  key={slug}
                  className="pizza-turn"
                  initial={reduced ? { opacity: 0 } : { x: '27%', scale: 0.76, rotate: -90, opacity: 0 }}
                  animate={reduced ? { opacity: 1 } : { x: 0, scale: [0.76, 1.04, 1], rotate: 0, opacity: 1 }}
                  exit={
                    reduced
                      ? { opacity: 0 }
                      : {
                          x: '-40%',
                          scale: 0.74,
                          rotate: 90,
                          opacity: 0,
                          transition: { duration: 0.52, ease: out },
                        }
                  }
                  transition={{
                    duration: reduced ? 0.2 : 1.08,
                    ease: out,
                    opacity: { duration: 0.38 },
                    scale: { times: [0, 0.61, 1], duration: 1.02, ease: out },
                  }}
                >
                  <picture>
                    <source media="(max-width: 899px)" srcSet={pizzaSrc(slug, 'small')} />
                    <img
                      src={pizzaSrc(slug)}
                      alt={name}
                      draggable="false"
                      fetchPriority="high"
                      width="1600"
                      height="1600"
                    />
                  </picture>
                </motion.span>
              </AnimatePresence>
            </motion.button>
            {rising && !reduced && <Rise finish={() => setRising(false)} />}
          </motion.div>
          <motion.div className="pizza-zone" style={{ opacity: reduced ? 1 : fade }}>
            {[-1, 1].map((dir) => {
              const other = pizzas[(index + dir + pizzas.length) % pizzas.length]
              return (
                <button
                  key={dir}
                  className={'preview ' + (dir < 0 ? 'previous' : 'next')}
                  data-next={dir > 0 ? '' : undefined}
                  data-prev={dir < 0 ? '' : undefined}
                  aria-label={(dir < 0 ? 'Pizza sebelumnya, ' : 'Pizza berikutnya, ') + other.name}
                  onClick={() => step(dir)}
                >
                  <AnimatePresence initial={false}>
                    <motion.img
                      key={other.slug}
                      src={pizzaSrc(other.slug, 'thumb')}
                      alt=""
                      width={1600}
                      height={1600}
                      initial={{ opacity: 0, rotate: reduced ? 0 : 45 * dir }}
                      animate={{ opacity: 1, rotate: 0 }}
                      exit={{ opacity: 0, rotate: reduced ? 0 : -45 * dir }}
                      transition={{ ...ui, duration: reduced ? 0.2 : 0.6 }}
                    />
                  </AnimatePresence>
                  <span className="arrow-ring">
                    <Icon name="arrow" size={26} className={dir < 0 ? 'rotate-180' : ''} />
                  </span>
                  <span className="preview-name">{other.name}</span>
                </button>
              )
            })}
          </motion.div>
          <motion.div className="clock-wrap" style={{ opacity: reduced ? 1 : fade }}>
            <OvenClock />
          </motion.div>
          <motion.div className="order-block" style={{ opacity: reduced ? 1 : fade }}>
            <Button
              data-order
              disabled={soldOut}
              className="order"
              onClick={order}
              aria-label={(soldOut ? 'Habis ' : 'Pesan ') + name + ' · ' + rupiah(price)}
            >
              <Roll value={name}>
                {soldOut ? 'Habis' : 'Pesan ' + name.split(' ')[0]} <span className="mx-1">·</span>{' '}
                {rupiah(price)}
              </Roll>
              <Icon name="plus" size={20} />
            </Button>
          </motion.div>
        </div>
        {!menu && (
          <Link to="/#menu" className="jump-menu" aria-label="Gulir ke menu">
            Lihat menu
          </Link>
        )}
        <motion.div
          className="menu-panel"
          tabIndex={-1}
          inert={!reduced && !menu}
          style={reduced ? {} : { opacity: plates, y: rise }}
        >
          <p className="label">Menu malam ini</p>
          <h2>{counts[pizzas.length - 1]?.replace('_', ' ')} pizza. Satu adonan.</h2>
          <div role="group" className="menu-filters" aria-label="Saring pizza">
            {['Semua', ...new Set(pizzas.flatMap((p) => p.filters))].map((k) => (
              <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}>
                {k}
              </button>
            ))}
          </div>
          <span className="sr-only" aria-live="polite">
            {visible.length} pizza
          </span>
          <ul
            className={'menu-list' + (pizzas.length > 4 ? ' several' : '')}
            style={{ '--cols': pizzas.length > 6 ? Math.ceil(pizzas.length / 2) : pizzas.length } as CSSProperties}
            data-rows={pizzas.length > 6 ? 2 : 1}
          >
            <AnimatePresence initial={false} mode="popLayout">
              {visible.map((p) => (
                <motion.li
                  className={'menu-row ' + tone(p.slug)}
                  key={p.slug}
                  layout={!reduced}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={ui}
                >
                  <MenuRow pizza={p} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          <Link className="builder-link" to="/racik">
            Bikin pizzamu <Icon name="outside" size={16} />
          </Link>
        </motion.div>
      </div>
    </section>
  )
}

function MenuRow({ pizza }: { pizza: Pizza }) {
  const { put } = useCart()
  const { name, ingredients, price, slug } = pizza
  const soldOut = !useMenu().available(line(slug))
  const reduced = useReducedMotion()
  const x = useSpring(0, spring),
    y = useSpring(0, spring)
  const image = useRef<HTMLImageElement>(null)
  return (
    <>
      <Link
        to={'/menu/' + slug}
        onPointerMove={(e) => {
          if (reduced || e.pointerType !== 'mouse') return
          const rect = e.currentTarget.getBoundingClientRect()
          x.set(((e.clientX - rect.left) / rect.width - 0.5) * 22)
          y.set(((e.clientY - rect.top) / rect.height - 0.5) * 22)
        }}
        onPointerLeave={() => {
          x.set(0)
          y.set(0)
        }}
      >
        <div className="plate">
          <motion.div className="menu-preview" data-plate={slug} style={{ x, y }}>
            <motion.img
              ref={image}
              layoutId={'pizza-' + slug}
              transition={{ duration: 0.7, ease: out }}
              src={pizzaSrc(slug, 'thumb')}
              alt=""
              width="256"
              height="256"
              loading="lazy"
            />
          </motion.div>
          <strong className="amount">{rupiah(price)}</strong>
        </div>
        <h3>{name}</h3>
        <p>{ingredients}</p>
      </Link>
      <Button
        className="outline"
        disabled={soldOut}
        aria-label={(soldOut ? 'Habis ' : 'Tambah ') + name}
        onClick={() => put(line(slug), image.current)}
      >
        {soldOut ? (
          'Habis'
        ) : (
          <>
            <Icon name="plus" size={16} /> Tambah
          </>
        )}
      </Button>
    </>
  )
}
function FAQ() {
  const { zones, toppingLimit } = useMenu()
  const questions = [
    {
      title: 'Ada ukuran apa saja?',
      answer: `Pilih ${sizes.join(' atau ')} di halaman pizza favoritmu. Harga langsung berubah sesuai pilihanmu.`,
    },
    {
      title: 'Bisa racik pizza sendiri?',
      answer: (
        <>
          Bisa. Pilih dasar tomat atau minyak zaitun, tentukan kejunya, lalu tambah hingga {toppingLimit}{' '}
          topping.
          <Link to="/racik">
            Racik pizza <Icon name="arrow" size={16} />
          </Link>
        </>
      ),
    },
    {
      title: 'Bisa antar ke area mana saja?',
      answer: !zones.length
        ? 'Saat ini hanya tersedia ambil sendiri.'
        : `Pilihan antar mencakup ${new Intl.ListFormat('id').format(zones.map(({ name }) => name))}. Pilih area di keranjang untuk melihat ongkos dan perkiraan waktu antar.`,
    },
    {
      title: 'Kalau mau ambil sendiri?',
      answer: 'Pilih “Ambil sendiri” saat checkout, lalu tentukan waktunya. Ongkos antar otomatis dihapus.',
    },
    {
      title: 'Apa saya perlu membayar?',
      answer:
        'Tidak. Ini simulasi pemesanan. Pakai data contoh, ya. Tidak ada uang yang ditagih atau pizza yang dikirim.',
    },
  ]

  return (
    <section className="faq wrap section" id="faq" aria-labelledby="faq-title" tabIndex={-1}>
      <h2 id="faq-title">Sering ditanya.</h2>
      <div>
        {questions.map(({ title, answer }) => (
          <details key={title}>
            <summary>
              {title}
              <Icon name="plus" />
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  )
}

export function Home() {
  return (
    <>
      <Hero />
      <Preparation />
      <Packing />
      <Pantry />
      <FAQ />
      <Visit />
    </>
  )
}
