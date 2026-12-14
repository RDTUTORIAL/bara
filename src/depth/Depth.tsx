import { useReducedMotion } from '../preference'
import { useEffect, useRef } from 'react'
import { type MotionValue } from 'framer-motion'

let softwareRenderer = false
export type Kind = 'board' | 'box' | 'kitchen'
export type SceneInput = { kind: Kind; progress: MotionValue<number> }

// Three.js owns only the canvas. Each parent keeps its accessible DOM and photographic fallback.
export function Depth({ kind, progress }: SceneInput) {
  const node = useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const host = node.current
    if (
      !host ||
      reduced ||
      navigator.hardwareConcurrency <= 4 ||
      softwareRenderer ||
      !window.WebGL2RenderingContext
    )
      return
    let unmount: (() => void) | undefined
    let retire: (() => void) | undefined
    let active = true
    let version = 0
    function release() {
      version++
      unmount?.()
      unmount = undefined
      retire?.()
      retire = undefined
      host!.replaceChildren()
      host!.classList.remove('ready')
    }
    const observer = new IntersectionObserver(
      async ([entry]) => {
        if (!active || softwareRenderer) return
        if (!entry.isIntersecting) {
          release()
          return
        }
        const ticket = ++version
        const canvas = document.createElement('canvas')
        const context = canvas.getContext('webgl2', {
          alpha: true,
          antialias: true,
          failIfMajorPerformanceCaveat: true,
        })
        if (!context) return
        const debug = context.getExtension('WEBGL_debug_renderer_info')
        if (
          debug &&
          /swiftshader|llvmpipe|software rasterizer/i.test(
            context.getParameter(debug.UNMASKED_RENDERER_WEBGL),
          )
        ) {
          softwareRenderer = true
          context.getExtension('WEBGL_lose_context')?.loseContext()
          return
        }
        const lost = () => {
          if (ticket === version) release()
        }
        canvas.addEventListener('webglcontextlost', lost, { once: true })
        retire = () => {
          canvas.removeEventListener('webglcontextlost', lost)
          if (!context.isContextLost()) context.getExtension('WEBGL_lose_context')?.loseContext()
        }
        try {
          const { mount } = await import('./scene')
          if (ticket !== version) return
          host.append(canvas)
          const dispose = await mount(canvas, context, { kind, progress }, () => {
            if (version === ticket) host.classList.add('ready')
          })
          if (ticket !== version) dispose()
          else unmount = dispose
        } catch {
          if (ticket === version) release()
        }
      },
      { rootMargin: '260px 0px' },
    )
    observer.observe(host)
    return () => {
      active = false
      observer.disconnect()
      release()
    }
  }, [kind, progress, reduced])
  return <span ref={node} className={'depth depth-' + kind} aria-hidden="true" />
}
