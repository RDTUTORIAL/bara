// Both the photo and the 3D tray use the same cuts, starting at the upper right.
export const sliceArc = Math.PI / 4
export const sliceGap = 0.017 // radial offset as a fraction of the pizza diameter
export const slices = Array.from({ length: 8 }, (_, index) => {
  const angle = (1 - index) * sliceArc
  return { angle, x: Math.cos(angle), y: Math.sin(angle) }
})

// Normalized to the pizza diameter. The other seven pieces stay in the tray.
export function slicePose(index: number, p: number, packed: boolean) {
  const range = (start: number, end: number) => Math.min(1, Math.max(0, (p - start) / (end - start)))
  const spread = packed ? 1 : range(0.932, 0.95)
  const lift = index !== 0 ? 0 : packed ? 1 - range(0.12, 0.29) : range(0.945, 0.99)
  const offset = spread * sliceGap + lift * 0.21
  return {
    x: slices[index].x * offset,
    y: slices[index].y * offset,
    lift,
    scale: 1 + lift * 0.12,
    tilt: (lift * Math.PI) / 30,
  }
}
