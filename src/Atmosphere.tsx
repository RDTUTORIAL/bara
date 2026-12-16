import { useMenu, hourLabel } from './Menu'
import { useReducedMotion } from './preference'
import { useEffect, useRef, useState } from 'react'
import { animate, motion } from 'framer-motion'
import { Flame } from './brand'
import { untilOpening } from './order'
import { out } from './motion'

export function OvenClock() {
  const { opens, closes, hours, store, received } = useMenu()
  const [tick, setTick] = useState(() => performance.now())
  useEffect(() => {
    const interval = setInterval(() => setTick(performance.now()), 1000)
    return () => clearInterval(interval)
  }, [])
  const now = store ? Date.parse(store.serverTime) + Math.max(0, tick - received) : Date.now()
  const wait = untilOpening(now, opens, closes)
  const time = [Math.floor(wait / 3600), Math.floor(wait / 60) % 60, wait % 60]
    .map((x) => String(x).padStart(2, '0'))
    .join(':')
  return (
    <span className="oven-time" title={'Setiap hari, pukul ' + hours}>
      <Flame />
      {store?.paused ? (
        'Layanan dijeda'
      ) : wait ? (
        <>
          <span>Tungku tutup · Buka dalam </span>
          <time>{time}</time>
        </>
      ) : (
        'Tungku buka · Sampai ' + hourLabel(closes) + ' WITA'
      )}
    </span>
  )
}

// Framer Motion owns the intro and hands the final dough silhouette to the hero image.
export function Rise({ finish }: { finish: () => void }) {
  const counter = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const step = animate(0, 100, {
      duration: 1.12,
      ease: 'easeInOut',
      onUpdate: (n) => {
        if (counter.current) counter.current.textContent = String(Math.round(n))
      },
    })
    return () => step.stop()
  }, [])
  return (
    <motion.div
      className="rise"
      aria-hidden="true"
      initial={{ opacity: 1 }}
      animate={{ opacity: [1, 1, 0] }}
      transition={{ duration: 1.44, times: [0, 0.78, 1] }}
      onAnimationComplete={finish}
    >
      <motion.img
        src="/img/small/method-dough-ball.webp"
        width="448"
        height="448"
        alt=""
        initial={{ scale: 0.13, y: '-32%' }}
        animate={{ scale: [0.13, 0.31, 0.4, 1.04], y: ['-32%', '-31%', '-24%', '0%'] }}
        transition={{ duration: 1.4, ease: 'easeInOut', times: [0, 0.5, 0.7, 1] }}
      />
      <div className="rise-count">
        <Flame />
        <span ref={counter}>0</span>
      </div>
    </motion.div>
  )
}

// A short loop of filtered noise and sparse transients. No audio until an explicit click.
function crackle() {
  const ctx = new AudioContext()
  const sound = ctx.createBuffer(1, ctx.sampleRate * 8, ctx.sampleRate)
  const samples = sound.getChannelData(0)
  let low = 0,
    burst = 0
  for (let i = 0; i < samples.length; i++) {
    const noise = Math.random() * 2 - 1
    low = 0.972 * low + 0.028 * noise
    burst = Math.random() < 7 / ctx.sampleRate ? 0.14 + Math.random() * 0.32 : burst * 0.992
    samples[i] = (low + burst * noise) * 0.24
  }
  const loop = ctx.createBufferSource()
  loop.buffer = sound
  loop.loop = true
  loop.connect(ctx.destination)
  loop.start()
  return ctx
}

export function Sound() {
  const [on, setOn] = useState(false)
  const audio = useRef<AudioContext | null>(null)
  useEffect(
    () => () => {
      void audio.current?.close()
    },
    [],
  )
  if (!window.AudioContext) return null
  return (
    <button
      className="sound"
      type="button"
      title="Suara tungku"
      aria-label="Suara tungku"
      aria-pressed={on}
      onClick={async () => {
        if (audio.current) {
          void audio.current.close()
          audio.current = null
          setOn(false)
          return
        }
        try {
          const ctx = crackle()
          audio.current = ctx
          await ctx.resume()
          if (audio.current === ctx) setOn(true)
        } catch {
          void audio.current?.close()
          audio.current = null
          setOn(false)
        }
      }}
    >
      <svg
        viewBox="0 0 24 24"
        width="20"
        height="20"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3 9h4l5-5v16l-5-5H3z" />
        <path d={on ? 'M16 9q3 3 0 6m3-9q6 6 0 12' : 'm16 10 5 5m0-5-5 5'} />
      </svg>
    </button>
  )
}

export function Embers() {
  const reduced = useReducedMotion()
  const [burst, setBurst] = useState(0)
  useEffect(() => {
    let buffer = ''
    function listen(e: KeyboardEvent) {
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.repeat ||
        e.isComposing ||
        (e.target instanceof HTMLElement && e.target.closest('input,select,textarea,[contenteditable]'))
      ) {
        buffer = ''
        return
      }
      buffer = (buffer + e.key.toLowerCase()).slice(-4)
      if (buffer === 'bara') setBurst(Date.now())
    }
    window.addEventListener('keydown', listen)
    return () => window.removeEventListener('keydown', listen)
  }, [])
  useEffect(() => {
    if (!burst) return
    const timer = setTimeout(() => setBurst(0), 1450)
    return () => clearTimeout(timer)
  }, [burst])
  return burst ? (
    <div className="embers" aria-hidden="true" key={burst}>
      {Array.from({ length: 42 }, (_, i) => (
        <motion.i
          key={i}
          style={{ left: ((i * 71) % 100) + '%', top: reduced ? ((i * 53) % 100) + '%' : '79%' }}
          initial={{ opacity: 0 }}
          animate={
            reduced
              ? { opacity: [0, 1, 0] }
              : {
                  opacity: [0, 1, 0],
                  x: [0, Math.cos(i) * 190],
                  y: [0, -innerHeight * (0.2 + (i % 9) * 0.1)],
                  rotate: 290,
                }
          }
          transition={{ duration: 1, delay: (i % 10) * 0.04, ease: out }}
        />
      ))}
    </div>
  ) : null
}
