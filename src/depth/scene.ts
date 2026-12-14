import {
  WebGLRenderer,
  Scene,
  Mesh,
  OrthographicCamera,
  DirectionalLight,
  HemisphereLight,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
} from 'three'
import type { SceneInput } from './Depth'
import { board, carton, kitchen } from './models'

const assets = {
  board: ['texture-wood'],
  kitchen: ['method-oven'],
  box: ['texture-kraft', 'small/pizza-margherita'],
}

export async function mount(
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
  { kind, progress }: SceneInput,
  ready: () => void,
) {
  const loader = new TextureLoader()
  const textures = await Promise.all(
    assets[kind].map(async (name) => {
      const map = await loader.loadAsync('/img/' + name + '.webp')
      map.colorSpace = SRGBColorSpace
      return map
    }),
  )
  if (context.isContextLost() || !canvas.isConnected) {
    textures.forEach((texture) => texture.dispose())
    return () => {}
  }
  const scene = new Scene()
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.05, 16)
  camera.position.z = 6
  if (kind === 'board') {
    camera.top = 1.38
  }
  if (kind === 'kitchen') {
    camera.left = -1.42
    camera.right = 1.42
  }
  if (kind === 'box') {
    camera.top = 3.12
    camera.bottom = -1.17
    // Allow for the lifted slice in flight as well as the tilted open lid.
    camera.left = -1.5
    camera.right = 1.5
  }
  camera.updateProjectionMatrix()
  const light = new DirectionalLight(0xfff2dc, 2.35)
  light.position.set(-3, 5, 6)
  scene.add(light, new HemisphereLight(0xfffaf0, 0x6d3924, 1.5))
  const pointer = new Vector2()
  const point = (e: PointerEvent) => pointer.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5)
  const draw =
    kind === 'box'
      ? carton(scene, textures[0], textures[1])
      : kind === 'kitchen'
        ? kitchen(scene, textures[0])
        : board(scene, textures[0])
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas
    renderer.setPixelRatio(Math.min(1.5, devicePixelRatio, 1600 / Math.max(w, h)))
    renderer.setSize(w, h, false)
    restart()
  }
  const size = new ResizeObserver(resize)
  let visible = false,
    frame = 0,
    painted = false
  function render(ms: number) {
    frame = 0
    if (!visible || document.hidden) return
    const p = progress.get()
    if (kind === 'board' && p >= 0.8) return
    draw(ms / 1000, p, pointer)
    renderer.render(scene, camera)
    if (!painted) {
      painted = true
      ready()
    }
    const moving = kind === 'board' || (kind === 'kitchen' && (p < 0.16 || (p > 0.533 && p < 0.73)))
    if (moving) frame = requestAnimationFrame(render)
  }
  function restart() {
    if (!frame) frame = requestAnimationFrame(render)
  }
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    restart()
  })
  resize()
  size.observe(canvas)
  view.observe(canvas)
  const off = progress.on('change', restart)
  document.addEventListener('visibilitychange', restart)
  if (kind === 'board') window.addEventListener('pointermove', point)
  return () => {
    off()
    cancelAnimationFrame(frame)
    document.removeEventListener('visibilitychange', restart)
    window.removeEventListener('pointermove', point)
    view.disconnect()
    size.disconnect()
    const materials = new Set<{ dispose: () => void }>()
    scene.traverse((obj) => {
      if (obj instanceof Mesh) {
        obj.geometry.dispose()
        materials.add(obj.material)
      }
    })
    materials.forEach((m) => m.dispose())
    textures.forEach((t) => t.dispose())
    renderer.dispose()
  }
}
