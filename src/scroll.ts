import { useReducedMotion } from './preference'
import { useLayoutEffect, type RefObject } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useMotionValue } from 'framer-motion'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)
gsap.ticker.lagSmoothing(0)

export function connectScroll() {
  const instance = new Lenis({ lerp: 0.13, autoRaf: false })
  const tick = (seconds: number) => instance.raf(seconds * 1000)
  const update = () => ScrollTrigger.update()
  instance.on('scroll', update)
  gsap.ticker.add(tick)
  return {
    instance,
    disconnect() {
      gsap.ticker.remove(tick)
      instance.off('scroll', update)
      instance.destroy()
    },
  }
}

// CSS pins the stage. GSAP measures travel only. Framer Motion owns the DOM transforms.
export function useStage(ref: RefObject<HTMLElement | null>) {
  const p = useMotionValue(0)
  const reduced = useReducedMotion()
  useLayoutEffect(() => {
    if (reduced || !ref.current) return
    const sync = (self: ScrollTrigger) => p.set(self.progress)
    const tracker = ScrollTrigger.create({
      trigger: ref.current,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: sync,
      onRefresh: sync,
    })
    const observer = new ResizeObserver(() => tracker.refresh())
    observer.observe(ref.current)
    return () => {
      observer.disconnect()
      tracker.kill()
    }
  }, [p, ref, reduced])
  return p
}
