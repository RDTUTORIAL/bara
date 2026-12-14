import { useReducedMotion } from './preference'
import { useEffect, useState, type ReactNode, type MouseEvent, type ComponentProps } from 'react'
import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion'
import type Lenis from 'lenis'
import { connectScroll } from './scroll'
import { useLocation } from 'react-router-dom'

export const out = [0.22, 1, 0.36, 1] as const
export const inOut = [0.65, 0, 0.35, 1] as const
export const spring = { stiffness: 260, damping: 26 }
export const ui = { duration: 0.45, ease: out }

export function Words({ children }: { children: string }) {
  const reduced = useReducedMotion()
  return children.split(' ').map((word, i) => (
    <span key={i} className="word-mask">
      <motion.span
        initial={{ y: reduced ? 0 : '110%', opacity: 0 }}
        whileInView={{ y: 0, opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: reduced ? 0.2 : 0.85, ease: out, delay: reduced ? 0 : i * 0.06 }}
      >
        {word}
      </motion.span>{' '}
    </span>
  ))
}

export function Roll({
  value,
  children,
  className = '',
}: {
  value: string
  children?: ReactNode
  className?: string
}) {
  const reduced = useReducedMotion()
  return (
    <span className={'roll ' + className}>
      <AnimatePresence initial={false}>
        <motion.span
          key={value}
          initial={{ opacity: 0, y: reduced ? 0 : '110%' }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduced ? 0 : '-110%' }}
          transition={{ duration: reduced ? 0.16 : 0.46, ease: out }}
        >
          {children ?? value}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

type ButtonProps = Omit<ComponentProps<typeof motion.button>, 'children'> & { children: ReactNode }
export function Button({ className = '', children, type = 'button', ...props }: ButtonProps) {
  const reduced = useReducedMotion()
  const x = useSpring(0, spring),
    y = useSpring(0, spring)
  function move(e: MouseEvent<HTMLButtonElement>) {
    if (reduced || !matchMedia('(hover:hover) and (pointer:fine)').matches) return
    const rect = e.currentTarget.getBoundingClientRect()
    x.set(((e.clientX - rect.left) / rect.width - 0.5) * 14)
    y.set(((e.clientY - rect.top) / rect.height - 0.5) * 14)
  }
  return (
    <motion.button
      type={type}
      className={'button ' + className}
      style={{ x, y }}
      onMouseMove={move}
      onMouseLeave={() => {
        x.set(0)
        y.set(0)
      }}
      whileTap={reduced ? undefined : { scale: 0.96 }}
      transition={{ duration: 0.2 }}
      {...props}
    >
      <span className="label-mask">
        <span>{children}</span>
        <span aria-hidden="true">{children}</span>
      </span>
    </motion.button>
  )
}

export function usePageScroll(locked: boolean) {
  const { pathname, hash, key } = useLocation()
  const reduced = useReducedMotion()
  const [lenis, setLenis] = useState<Lenis>()
  useEffect(() => {
    if (reduced) return
    const { instance, disconnect } = connectScroll()
    setLenis(instance)
    return () => {
      disconnect()
      setLenis(undefined)
    }
  }, [reduced])
  useEffect(() => {
    if (locked) lenis?.stop()
    else lenis?.start()
    document.documentElement.classList.toggle('locked', locked)
    return () => document.documentElement.classList.remove('locked')
  }, [locked, lenis])
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(hash.slice(1))
      const offset =
        target && (reduced || !['cara', 'menu', 'lokasi'].includes(target.id))
          ? -(document.querySelector('header')?.offsetHeight ?? 0)
          : 0
      if (target) {
        if (lenis) lenis.scrollTo(target, { offset, force: true, duration: 1.1 })
        else
          window.scrollTo({
            top: scrollY + target.getBoundingClientRect().top + offset,
            behavior: reduced ? 'instant' : 'smooth',
          })
        const destination =
          target.id === 'menu' && reduced ? document.querySelector<HTMLElement>('.menu-panel') : target
        destination?.focus({ preventScroll: true })
      } else {
        if (lenis) lenis.scrollTo(0, { immediate: true, force: true })
        else window.scrollTo(0, 0)
        const main = document.querySelector('main')
        const focusedRoute = document.activeElement?.closest<HTMLElement>('[data-route]')
        if (focusedRoute?.dataset.route !== pathname) main?.focus({ preventScroll: true })
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [pathname, hash, key, lenis, reduced])
}

export function Cursor() {
  const x = useMotionValue(-120),
    y = useMotionValue(-120)
  const [mode, setMode] = useState<'link' | 'pizza' | 'dot' | 'off'>('off')
  useEffect(() => {
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || !(event.target instanceof Element)) return setMode('off')
      x.set(event.clientX)
      y.set(event.clientY)
      setMode(
        event.target.closest('[data-pizza]')
          ? 'pizza'
          : event.target.closest('a,button,summary,input,select,label')
            ? 'link'
            : 'dot',
      )
    }
    const leave = () => setMode('off')
    const onScroll = () => setMode('dot')
    window.addEventListener('scroll', onScroll)
    window.addEventListener('pointermove', move)
    document.addEventListener('mouseleave', leave)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('pointermove', move)
      document.removeEventListener('mouseleave', leave)
    }
  }, [x, y])
  return (
    <motion.div className={'cursor ' + mode} aria-hidden="true" style={{ x, y }}>
      <span>{mode === 'pizza' ? 'Pesan' : ''}</span>
    </motion.div>
  )
}
