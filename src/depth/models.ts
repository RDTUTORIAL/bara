import {
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
  type Scene,
  type Texture,
} from 'three'
import { surface, vapour, fire, particleVertex, particleColor } from './shaders'
import { sliceArc, slicePose, slices } from '../slices'

const range = (p: number, start: number, end: number) => Math.min(1, Math.max(0, (p - start) / (end - start)))

export function board(scene: Scene, map: Texture) {
  const wood = new MeshStandardMaterial({ map, roughness: 0.8 })
  const plate = new Mesh(new CylinderGeometry(0.97, 0.95, 0.083, 96), wood)
  plate.rotation.x = Math.PI / 2
  const clock = { value: 0 }
  const steam = new Mesh(
    new PlaneGeometry(1.67, 0.74),
    new ShaderMaterial({
      uniforms: { clock },
      vertexShader: surface,
      fragmentShader: vapour,
      transparent: true,
      depthWrite: false,
    }),
  )
  steam.position.set(0, 1, 0.12)
  scene.add(plate, steam)
  const eased = new Vector2()
  return (time: number, _p: number, pointer: Vector2) => {
    eased.lerp(pointer, 0.09)
    plate.rotation.x = Math.PI / 2 + 0.08 * eased.y
    plate.rotation.y = -0.075 * eased.x
    clock.value = time
  }
}

export function carton(scene: Scene, kraft: Texture, pizza: Texture) {
  const box = new Group()
  scene.add(box)
  const paper = new MeshStandardMaterial({ map: kraft, roughness: 0.93 })
  const edge = new MeshStandardMaterial({ map: kraft, color: 0xb68b5e, roughness: 0.96 })
  const liner = new MeshStandardMaterial({ map: kraft, color: 0xffebc6 })
  function panel(
    parent: Group,
    material: MeshStandardMaterial,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
  ) {
    const part = new Mesh(new BoxGeometry(w, h, d), material)
    part.position.set(x, y, z)
    parent.add(part)
  }
  // The tray sits in XY, its back fold runs along the X axis.
  panel(box, liner, 1.9, 1.9, 0.045, 0, 0, 0)
  for (const side of [-1, 1]) {
    panel(box, edge, 1.92, 0.055, 0.215, 0, side * 0.94, 0.085)
    panel(box, paper, 0.052, 1.84, 0.215, side * 0.94, 0, 0.085)
    panel(box, paper, 0.21, 0.09, 0.2, side * 0.87, -0.88, 0.084)
  }
  const pie = new Group()
  const topping = new MeshBasicMaterial({ map: pizza, transparent: true, alphaTest: 0.08 })
  const diameter = 1.75
  for (const [index, { angle }] of slices.entries()) {
    // Partial circles preserve the UVs of the original, uncut pizza.
    const sector = new CircleGeometry(diameter / 2, 18, angle - sliceArc / 2, sliceArc)
    const piece = new Mesh(sector, topping)
    const { x, y } = slicePose(index, 1, true)
    piece.position.set(x * diameter, y * diameter, 0)
    pie.add(piece)
  }
  const lifted = pie.children[0]
  box.add(pie)
  const hinge = new Group()
  hinge.position.set(0, 0.96, 0.22)
  box.add(hinge)
  panel(hinge, paper, 1.94, 1.93, 0.048, 0, -0.965, 0)
  panel(hinge, edge, 1.74, 0.04, 0.18, 0, -1.93, -0.07)
  for (const side of [-1, 1]) panel(hinge, edge, 0.04, 1.74, 0.18, side * 0.966, -0.965, -0.072)
  panel(hinge, paper, 0.38, 0.072, 0.04, 0, -1.94, 0.002)
  return (_time: number, p: number) => {
    const land = 1 - Math.pow(1 - range(p, 0.01, 0.27), 2)
    const fold = range(p, 0.31, 0.51)
    const impact = range(p, 0.595, 0.636)
    const shake = Math.sin(impact * 20) * (1 - impact) * 0.022
    pie.visible = p > 0.01
    topping.opacity = range(p, 0.01, 0.09)
    pie.position.set(0, 1.65 * (1 - land), 0.065 + 0.63 * (1 - range(p, 0.15, 0.28)))
    const { x, y, lift, scale, tilt } = slicePose(0, p, true)
    lifted.position.set(x * diameter, y * diameter, 0.18 * lift)
    lifted.scale.setScalar(scale)
    lifted.rotation.z = -tilt
    hinge.rotation.x = -3.05 * (1 - fold)
    box.rotation.set(-0.24 * (1 - fold) - 0.04 + shake, shake, -0.075 * (1 - fold))
    box.position.y = shake
  }
}

export function kitchen(scene: Scene, map: Texture) {
  const uniforms = {
    clock: { value: 0 },
    phase: { value: 0 },
    heat: { value: 0 },
    intensity: { value: 0 },
    picture: { value: map },
    size: { value: 1 },
  }
  const fireplace = new Mesh(
    new PlaneGeometry(2.84, 2),
    new ShaderMaterial({
      uniforms,
      vertexShader: surface,
      fragmentShader: fire,
      transparent: true,
      depthWrite: false,
    }),
  )
  scene.add(fireplace)
  // Instance one small disc per fleck. Fixed seeds keep the cloud coherent on reverse.
  function particles(count: number, flour: boolean) {
    const seeds = new Float32Array(count * 3)
    let seed = 234
    for (let i = 0; i < seeds.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      seeds[i] = seed / 4294967296
    }
    const disc = new CircleGeometry(1, 5)
    const geometry = new InstancedBufferGeometry()
    geometry.index = disc.index
    geometry.setAttribute('position', disc.getAttribute('position'))
    geometry.setAttribute('seed', new InstancedBufferAttribute(seeds, 3))
    geometry.instanceCount = count
    const mesh = new Mesh(
      geometry,
      new ShaderMaterial({
        uniforms,
        defines: flour ? { FLOUR: 1 } : {},
        vertexShader: particleVertex,
        fragmentShader: particleColor,
        transparent: true,
        depthWrite: false,
      }),
    )
    mesh.frustumCulled = false
    mesh.renderOrder = 1
    scene.add(mesh)
    return mesh
  }
  const flour = particles(2400, true)
  const sparks = particles(104, false)
  return (time: number, p: number) => {
    uniforms.phase.value = p
    uniforms.clock.value = time
    uniforms.intensity.value = range(p, 0.533, 0.575) * (1 - range(p, 0.683, 0.73))
    uniforms.heat.value = range(p, 0.555, 0.6) * (1 - range(p, 0.662, 0.704))
    fireplace.visible = uniforms.intensity.value > 0
    sparks.visible = uniforms.heat.value > 0
    flour.visible = p < 0.16
  }
}
