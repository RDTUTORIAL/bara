import { useMenu } from './Menu'
import { useReducedMotion } from './preference'
import { Depth } from './depth/Depth'
import { Thumbnail } from './Composition'
import { useStage } from './scroll'
import { sliceArc, slicePose, slices } from './slices'
// Framer Motion owns UI and all 2D layers. ScrollTrigger only reports section progress.
import { useEffect, useRef, useState } from 'react'
import {
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  type MotionValue,
} from 'framer-motion'
import { Roll, Words, out } from './motion'
import { useCart } from './Cart'
import { rupiah, lineName } from './order'
import { Seal, Wordmark, Flame } from './brand'
import './story.css'

const markers = ['flour', 'dough-ball', 'dough-base', 'sauce', 'mozzarella', 'basil', 'oven', 'slice']
const steps = [
  { at: 0, title: 'Tepung', text: 'Segenggam tepung supaya adonan tak lengket.' },
  { at: 0.135, title: 'Adonan', text: 'Sudah 48 jam adonan ini mengembang.' },
  { at: 0.22, title: 'Bentuk', text: 'Tarik pelan dengan tangan. Biarkan pinggirnya tebal.' },
  { at: 0.293, title: 'Saus', text: 'Ratakan tomat Bedugul dari tengah ke tepi.' },
  { at: 0.373, title: 'Mozzarella', text: 'Sobek mozzarella buatan kami pagi ini.' },
  { at: 0.453, title: 'Basil', text: 'Petik enam helai basil segar dari Baturiti.' },
  { at: 0.533, title: 'Tungku', text: 'Cukup 90 detik di atas bara, sekitar 450°C.' },
  { at: 0.731, title: 'Potong', text: 'Delapan potong. Siapa duluan?' },
]
const stepAt = (p: number) => steps.findLastIndex(({ at }) => p >= at)
// Travel only in the final 6svh before a change, reaching the icon on its first frame.
const railTravel = 0.006
function railPosition(p: number) {
  const index = stepAt(p)
  const next = steps[index + 1]
  const advance = next ? Math.max(0, 1 - (next.at - p) / railTravel) : 0
  return (index + advance) / (steps.length - 1)
}
const cheese = [
  [35, 25, 43],
  [69, 55, -13],
  [49, 76, 120],
  [56, 35, 63],
  [22, 50, 11],
  [72, 33, 180],
  [32, 68, -83],
  [54, 54, 21],
  [65, 72, 38],
]
const leaves = [
  [48, 20, -30],
  [27, 42, 65],
  [77, 50, 37],
  [40, 57, 10],
  [53, 72, 88],
  [57, 43, -116],
]
type Progress = { p: MotionValue<number> }

function Ingredient({
  p,
  index,
  leaf,
  position: [x, y, angle],
}: Progress & { index: number; leaf: boolean; position: number[] }) {
  const start = (leaf ? 0.455 : 0.374) + index * (leaf ? 0.009 : 0.0064)
  const opacity = useTransform(p, [start, start + 0.01], [0, 1])
  const fall = useTransform(p, [start, start + 0.022, start + 0.027], [-190, 8, 0])
  const rotate = useTransform(p, [start, start + 0.024], [angle + (leaf ? 110 : 40), angle])
  const size = leaf ? 10 : 14
  return (
    <motion.img
      className="topping"
      style={{
        left: x - size / 2 + '%',
        top: y - size / 2 + '%',
        width: size + '%',
        rotate,
        y: fall,
        opacity,
      }}
      width={leaf ? 300 : 400}
      height={leaf ? 300 : 400}
      src={'/img/method-' + (leaf ? 'basil' : 'mozzarella') + '.webp'}
      loading="lazy"
      alt=""
    />
  )
}
function Cut({ p, index }: Progress & { index: number }) {
  const start = 0.747 + index * 0.049
  const scaleX = useTransform(p, [start, start + 0.042], [0, 1])
  const left = useTransform(p, [start, start + 0.042], ['-3%', '103%'])
  const opacity = useTransform(p, [start - 0.006, start + 0.002, start + 0.04, start + 0.046], [0, 1, 1, 0])
  return (
    <div className="cut" style={{ transform: 'rotate(' + (index * 45 + 22.5) + 'deg)' }}>
      <motion.i style={{ scaleX }} />
      <motion.img
        src="/img/method-knife.webp"
        alt=""
        width="1200"
        height="200"
        loading="lazy"
        style={{ left, opacity }}
      />
    </div>
  )
}

// Each wedge samples the same part of the photo on the board and in the tray.
function rim(angle: number) {
  return `${50 + 72 * Math.cos(angle)}% ${50 - 72 * Math.sin(angle)}%`
}
const wedges = slices.map(
  ({ angle }) => `polygon(50% 50%, ${rim(angle - sliceArc / 2)}, ${rim(angle + sliceArc / 2)})`,
)

function Slice({ p, index, packed }: Progress & { index: number; packed: boolean }) {
  const transform = useTransform(p, (v) => {
    const { x, y, tilt, scale } = slicePose(index, v, packed)
    return `translate(${x * 100}%, ${-y * 100}%) rotate(${tilt}rad) scale(${scale})`
  })
  return (
    <motion.div className="piece" style={{ transform }}>
      <img
        src="/img/pizza-margherita.webp"
        alt=""
        loading="lazy"
        width="1600"
        height="1600"
        style={{ clipPath: wedges[index] }}
      />
    </motion.div>
  )
}

function SlicedPizza({ p, packed = false }: Progress & { packed?: boolean }) {
  return (
    <div className="sliced" aria-hidden="true">
      {slices.map((_, index) => (
        <Slice key={index} index={index} p={p} packed={packed} />
      ))}
    </div>
  )
}

function Kitchen({ p }: Progress) {
  const board = useTransform(p, [0.534, 0.57, 0.682, 0.726], [1, 0, 0, 1])
  const flour = useTransform(p, [0.04, 0.115], [0, 1])
  const spread = useTransform(p, [0.04, 0.12], [0.36, 1])
  const haze = useTransform(p, [0.025, 0.08, 0.12], [0, 0.8, 0])
  const ball = useTransform(p, [0.136, 0.158, 0.225, 0.275], [0, 1, 1, 0])
  const ballY = useTransform(p, [0.134, 0.18, 0.197, 0.21], ['-115%', '4%', '-4%', '0%'])
  const ballHeight = useTransform(p, [0.14, 0.18, 0.197, 0.21, 0.275], [1.16, 0.8, 1.05, 1, 1.5])
  const ballWidth = useTransform(p, [0.14, 0.18, 0.197, 0.21, 0.275], [0.95, 1.15, 0.98, 1, 1.9])
  const dough = useTransform(p, [0.223, 0.28, 0.603, 0.65], [0, 1, 1, 0])
  const stretch = useTransform(p, [0.218, 0.29], [0.48, 1])
  const turn = useTransform(p, [0.22, 0.293], [-90, 0])
  const spiral = useTransform(p, [0.294, 0.37], [0, 1])
  const mask = useTransform(spiral, (v) => {
    const degrees = Math.min(360, v * 540)
    return (
      'conic-gradient(#000 ' +
      degrees +
      'deg,transparent 0),radial-gradient(closest-side,#000 ' +
      Math.max(0, v * 150 - 50) +
      '%, transparent 0)'
    )
  })
  const radius = useTransform(p, [0.293, 0.369], [0, 1])
  const oven = useTransform(p, [0.533, 0.575, 0.683, 0.73], [0, 1, 1, 0])
  const flame = useTransform(p, [0.576, 0.61, 0.664, 0.69], [0, 1, 1, 0])
  const peel = useTransform(p, [0.53, 0.565, 0.695, 0.73], ['72%', '0%', '0%', '72%'])
  const pizzaScale = useTransform(p, [0.559, 0.604, 0.658, 0.715], [1, 0.37, 0.37, 1])
  const pizzaY = useTransform(p, [0.56, 0.604, 0.658, 0.715], ['0%', '11%', '11%', '0%'])
  const tilt = useTransform(p, [0.558, 0.6, 0.665, 0.72], [0, 66, 66, 0])
  const cooked = useTransform(p, [0.6, 0.65], [0, 1])
  const whole = useTransform(p, [0.932, 0.944], [1, 0])
  const separated = useTransform(p, [0.93, 0.932], [0, 1])
  return (
    <motion.div
      className="kitchen"
      aria-hidden="true"
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.85, ease: out }}
    >
      <motion.div className="board" style={{ opacity: board }}>
        <img
          className="paddle"
          src="/img/method-paddle.webp"
          loading="lazy"
          width="2000"
          height="880"
          alt=""
        />
        <motion.img
          className="flour dust"
          style={{ opacity: haze, scale: spread }}
          src="/img/method-flour.webp"
          width="1200"
          height="1200"
          loading="lazy"
          alt=""
        />
        <motion.img
          className="flour"
          style={{ opacity: flour, scale: spread }}
          src="/img/method-flour.webp"
          width="1200"
          height="1200"
          loading="lazy"
          alt=""
        />
      </motion.div>
      <motion.img
        className="dough-ball"
        style={{ opacity: ball, scaleX: ballWidth, scaleY: ballHeight, y: ballY }}
        src="/img/method-dough-ball.webp"
        width="1000"
        height="1000"
        loading="lazy"
        alt=""
      />
      <motion.img
        className="oven"
        style={{ opacity: oven }}
        src="/img/method-oven.webp"
        width="2000"
        height="1400"
        loading="lazy"
        alt=""
      />
      <Depth kind="kitchen" progress={p} />
      <motion.div
        className="pie"
        style={{ scale: pizzaScale, y: pizzaY, rotateX: tilt, transformPerspective: 1000 }}
      >
        <motion.img
          className="peel"
          style={{ x: peel, opacity: oven }}
          src="/img/method-peel.webp"
          width="1600"
          height="600"
          loading="lazy"
          alt=""
        />
        <motion.div className="raw" style={{ scale: stretch, opacity: dough, rotate: turn }}>
          <img src="/img/method-dough-base.webp" width="1600" height="1600" loading="lazy" alt="" />
          <motion.img
            className="sauce"
            src="/img/method-sauce.webp"
            width="1600"
            height="1600"
            loading="lazy"
            style={{ scale: radius, maskImage: mask }}
            alt=""
          />
          {[cheese, leaves].map((set, k) =>
            set.map((pos, i) => <Ingredient key={k + '-' + i} p={p} leaf={!!k} index={i} position={pos} />),
          )}
        </motion.div>
        <motion.div className="baked" style={{ opacity: cooked }}>
          <motion.div style={{ opacity: separated }}>
            <SlicedPizza p={p} />
          </motion.div>
          <motion.div style={{ opacity: whole }}>
            <img src="/img/pizza-margherita.webp" width="1600" height="1600" loading="lazy" alt="" />
            {[0, 1, 2, 3].map((i) => (
              <Cut key={i} index={i} p={p} />
            ))}
          </motion.div>
        </motion.div>
      </motion.div>
      <motion.div className="fire" style={{ opacity: flame }}>
        <img src="/img/method-flames.webp" width="1200" height="600" loading="lazy" alt="" />
      </motion.div>
    </motion.div>
  )
}

export function Preparation() {
  const ref = useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  const scrollYProgress = useStage(ref)
  const near = useInView(ref, { margin: '450px 0px', once: true })
  const manual = useMotionValue(0.125)
  const p = reduced ? manual : scrollYProgress
  const [active, setActive] = useState(() => stepAt(p.get()))
  useEffect(() => setActive(stepAt(p.get())), [p])
  useMotionValueEvent(p, 'change', (v) => setActive(stepAt(v)))
  const rail = useTransform(p, railPosition)
  const dark = useTransform(p, [0.533, 0.57, 0.68, 0.731], [0, 1, 1, 0])
  const [hot, setHot] = useState(false)
  useMotionValueEvent(dark, 'change', (v) => setHot(v > 0.52))
  function jump(index: number) {
    const stage = ref.current!
    const at = index === 6 ? 0.63 : (steps[index + 1]?.at ?? 1) - railTravel - 0.001
    if (reduced) manual.set(at)
    else
      window.scrollTo({
        top:
          stage.getBoundingClientRect().top +
          window.scrollY +
          at * (stage.offsetHeight - document.documentElement.clientHeight),
        behavior: 'smooth',
      })
  }
  return (
    <section id="cara" ref={ref} tabIndex={-1} className={'story' + (reduced ? ' manual' : '')}>
      <div className={'stage' + (hot ? ' hot' : '')}>
        <motion.div className="back-oven" style={{ opacity: dark }} />
        <div className="wrap stage-grid">
          <div className="lesson">
            <p className="label">Dari dapur</p>
            <h2>
              <Words>Cara kami membuatnya</Words>
            </h2>
            <div className="steps">
              <div className="measure">
                <motion.i className="horizontal" style={{ scaleX: rail }} />
              </div>
              {steps.map(({ title }, i) => (
                <button
                  key={title}
                  onClick={() => jump(i)}
                  aria-label={'Langkah 0' + (i + 1) + ' ' + title}
                  aria-current={active === i ? 'step' : undefined}
                >
                  <img
                    src={'/img/thumb/method-' + markers[i] + '.webp'}
                    alt=""
                    width="44"
                    height="44"
                    loading="lazy"
                  />
                  <small>0{i + 1}</small> <span>{title}</span>
                </button>
              ))}
            </div>
            <div className="lesson-note">
              <Roll value={steps[active].text}>
                <strong>{steps[active].title}. </strong>
                {steps[active].text}
              </Roll>
            </div>
          </div>
          {near ? <Kitchen p={p} /> : <div className="kitchen" />}
        </div>
      </div>
    </section>
  )
}

function Band() {
  const { scrollY } = useScroll()
  const velocity = useVelocity(scrollY)
  const speed = useSpring(velocity, { stiffness: 140, damping: 24 })
  const ref = useRef<HTMLDivElement>(null)
  const visible = useInView(ref)
  const repeatWidth = useRef(0)
  useEffect(() => {
    const resize = new ResizeObserver(([entry]) => {
      repeatWidth.current = entry.contentRect.width / 2
    })
    resize.observe(ref.current!)
    return () => resize.disconnect()
  }, [])
  const reduced = useReducedMotion()
  const x = useMotionValue(0)
  useAnimationFrame((_, delta) => {
    if (!visible || reduced || !repeatWidth.current) return
    const width = repeatWidth.current
    x.set((x.get() - Math.min(delta, 60) * (0.065 + Math.min(0.6, Math.abs(speed.get()) * 0.00015))) % width)
  })
  return (
    <div className="band" aria-hidden="true">
      <motion.div ref={ref} style={{ x }}>
        {[0, 1].map((n) => (
          <span key={n}>{'SELALU PANAS · BARA · '.repeat(6)}</span>
        ))}
      </motion.div>
    </div>
  )
}

function Box({ p }: Progress) {
  const scale = useTransform(p, [0.345, 0.548], [0.615, 1])
  const move = useTransform(p, [0.345, 0.548], ['26%', '0%'])
  const drop = useTransform(p, [0.01, 0.23, 0.27, 0.32], ['-96%', '3%', '-2%', '0%'])
  const pizza = useTransform(p, [0.01, 0.09], [0, 1])
  const aboveLid = useTransform(p, (v) => (v < 0.31 ? 1 : 0))
  const fold = useTransform(p, [0.31, 0.51], [0, -179])
  const open = useTransform(p, [0.49, 0.545], [1, 0])
  const shut = useTransform(p, [0.49, 0.54], [0, 1])
  const seal = useTransform(p, [0.548, 0.58], [0, 1])
  const slam = useTransform(p, [0.55, 0.606, 0.626, 0.652], [1.6, 0.91, 1.05, 1])
  const rotation = useTransform(p, [0.55, 0.606, 0.65], [18, -16, -12])
  const shake = useTransform(p, [0.594, 0.603, 0.611, 0.62, 0.632], [0, 5, -4, 2, 0])
  const steam = useTransform(p, [0.64, 0.72], [0, 1])
  return (
    <motion.div className="box" style={{ x: shake, y: move, scale }}>
      <motion.div className="unpacked" style={{ opacity: open }}>
        <div className="box-tray" />
        <motion.div className="packed-pizza" style={{ y: drop, opacity: pizza, zIndex: aboveLid }}>
          <SlicedPizza p={p} packed />
        </motion.div>
        <motion.div className="box-lid" style={{ rotateX: fold, transformPerspective: 1200 }} />
      </motion.div>
      <motion.img
        loading="lazy"
        width="1800"
        height="1800"
        src="/img/box-closed.webp"
        alt="Kotak pizza BARA"
        style={{ opacity: shut }}
      />
      <Depth kind="box" progress={p} />
      <motion.div style={{ opacity: shut }} className="lid-ink" aria-hidden="true">
        <Wordmark />
        <span>CANGGU · BALI</span>
        <span className="sticker">
          <Flame />
          ±450°C
        </span>
      </motion.div>
      <motion.div className="seal-print" style={{ opacity: seal, scale: slam, rotate: rotation }}>
        <Seal />
      </motion.div>
      <motion.div className="steam" aria-hidden="true" style={{ opacity: steam }}>
        {[0, 1, 2].map((k) => (
          <svg key={k} viewBox="0 0 30 100">
            <path d="M15 98C-23 60 46 66 12 1" stroke="currentColor" fill="none" strokeWidth="4" />
          </svg>
        ))}
      </motion.div>
    </motion.div>
  )
}

export function Packing() {
  const ref = useRef<HTMLElement>(null)
  const scrollYProgress = useStage(ref)
  const near = useInView(ref, { margin: '550px 0px', once: true })
  const { items, show } = useCart()
  const {totals}=useMenu()
  const { subtotal } = totals(items, false)
  const finish = useMotionValue(1)
  const reduced = useReducedMotion()
  return (
    <section id="kotak" className={'packing' + (reduced ? ' manual' : '')} ref={ref}>
      <div className="stage">
        <div className="wrap packing-layout">
          {near ? <Box p={reduced ? finish : scrollYProgress} /> : <div className="box" />}
          <div className="pack-info">
            <p className="label">Dikemas panas</p>
            <h2>
              <Words>Tutup rapat. Siap meluncur.</Words>
            </h2>
            <p>Delapan potong, satu kotak. Buka selagi hangat.</p>
            <div className="pack-cart">
              <h3>Pesananmu</h3>
              {items.slice(0, 3).map((item, i) => (
                <p key={i}>
                  <Thumbnail item={item} />
                  {lineName(item)}
                  <b>× {item.qty}</b>
                </p>
              ))}
              {!items.length && <p>Kotak ini masih menunggu pilihanmu.</p>}
              {items.length > 3 && <p>+ {items.length - 3} pilihan lagi</p>}
              <button className="button" onClick={() => show(true)}>
                Lihat keranjang {subtotal > 0 && ' · ' + rupiah(subtotal)}
              </button>
            </div>
          </div>
        </div>
        <Band />
      </div>
    </section>
  )
}
