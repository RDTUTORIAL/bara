import { readFileSync, existsSync, writeFileSync } from 'node:fs'
const final = process.argv[2] || 'v2'
const phases = ['reference', 'before', final]
const names = ['Public preview', 'BARA v1', 'BARA ' + final.toUpperCase()]
let doc = `# Geometry and motion study

Measured in Chromium using [the same recording script](../scripts/recon/parity.mjs) and [local pin sweep](../scripts/recon/pins.mjs). The preview was viewed in public. No gated material, production assets or implementation were imported. The [first timing study](REFERENCE_ANALYSIS.md) gives the independent control timings.

Each column links its JSON measurements. Each wheel increment is at most 120 px with 120 ms between inputs. Images are matched by local action or page percentage, with the actual offset under each frame. Local captures use direct seeks every 2% of a pin, including its endpoints. In the measurements a dash means there was no corresponding visible element. All geometry is in CSS pixels unless marked %. Rounding, clipping, font metrics and inertial scroll can change the visible edge.

`
const table = (heads, rows) =>
  '| ' +
  heads.join(' | ') +
  ' |\n| ' +
  heads.map(() => '---').join(' | ') +
  ' |\n' +
  rows.map((row) => '| ' + row.join(' | ') + ' |').join('\n') +
  '\n\n'
const read = (path) => (existsSync(path) ? JSON.parse(readFileSync(path)) : null)
for (const device of ['desktop', 'mobile']) {
  const path = (phase, sub = '') => 'parity/' + phase + '/' + sub + device
  const data = phases.map((phase) => read('docs/' + path(phase) + '.json'))
  const pin = phases.map((phase) => read('docs/' + path(phase, 'pins/') + '.json'))
  const heads = names.map((n, i) => '[' + n + '](' + path(phases[i]) + '.json)')
  doc += '## ' + device + ' · ' + Object.values(data[0].viewport).join(' × ') + '\n\n'
  doc +=
    phases
      .map(
        (phase, i) =>
          '[' +
          names[i] +
          ' video](' +
          (phase === 'v2' ? 'build/video/v2/' + device : path(phase)) +
          '.webm)',
      )
      .join(' · ') + '\n\n'
  doc += '### Scene position / height / pinned travel\n\n'
  const scenes = [
    ['Selection', 'top', 'hero', 'hero'],
    ['Menu', 'top', 'menu', 'hero'],
    ['Method', 'method', 'cara', 'cara'],
    ['Packing', 'order', 'kotak', 'kotak'],
    ['Pantry', 'pantry', 'bahan', 'bahan'],
    ['Visit', 'visit', 'lokasi', 'lokasi'],
  ]
  doc += table(
    ['Stage', ...heads],
    [
      ...scenes.map(([name, ...sel]) => [
        name,
        ...data.map((d, i) => {
          const r = d.layout.section.find((s) => s.id === sel[i])
          return [r.y, r.height, r.travel].join(' / ')
        }),
      ]),
      ['Page travel', ...data.map((d) => d.layout.max)],
    ],
  )
  // The named footer shot occupies the final scroll offset in the recorder.
  const frameKey = (k) => (k === '100' ? 'lid' : k)
  const shots = (seq) =>
    table(
      ['Moment', ...names],
      seq.map((k) => [
        k,
        ...phases.map((phase, i) => {
          const key = frameKey(k)
          const m = data[i].frames[key]
          return m
            ? '![' + names[i] + ' ' + k + '](' + path(phase) + '-' + key + '.jpg)<br>' + m[0] + ' px'
            : '—'
        }),
      ]),
    )
  doc += shots([
    'start',
    'swap-move',
    'swap',
    'add-move',
    'add',
    'menu',
    'row',
    'flour',
    'basil',
    'oven',
    'cut',
    'box',
    'stamp',
    'pantry',
    'pin',
    'lid',
    'return',
  ])
  doc += '### Placement in % of viewport · x / y / width / height\n\n'
  const boxes = [
    ['start', 'header'],
    ['start', 'headline'],
    ['start', 'pizza'],
    ['start', 'thumb'],
    ['start', 'cta'],
    ['menu', 'menu'],
    ['basil', 'method'],
    ['basil', 'rail'],
    ['basil', 'step'],
    ['basil', 'caption'],
    ['basil', 'board'],
    ['box', 'packing'],
    ['pantry', 'map'],
    ['lid', 'footer'],
  ]
  const detail = final === 'v2' ? read('docs/parity/v2/details.json')?.[device] : null
  const get = (d, i, shot, key, type = false) => {
    const b = d[shot][key],
      w = d.viewport.width,
      h = d.viewport.height
    if (i === 2 && key === 'board' && detail) {
      const { x, y, width, height } = detail.paddle
      return [x / w, y / h, width / w, height / h].map((n) => (n * 100).toFixed(1)).join(' / ')
    }
    const buttons = pin[i]?.study?.buttons
    if (buttons?.length && key === 'rail' && !type) {
      const x = Math.min(...buttons.map((a) => a[0])),
        y = Math.min(...buttons.map((a) => a[1]))
      const width = Math.max(...buttons.map((a) => a[0] + a[2])) - x,
        height = Math.max(...buttons.map((a) => a[1] + a[3])) - y
      return [x / w, y / h, width / w, height / h].map((n) => (n * 100).toFixed(1)).join(' / ')
    }
    const r =
      key === 'caption'
        ? pin[i]?.study?.caption
        : key === 'headline' && type
          ? pin[i]?.title?.largest[0]
          : null
    if (r)
      return type
        ? r.slice(4).join(' / ')
        : r
            .slice(0, 4)
            .map((x, i) => ((x * 100) / (i % 2 ? h : w)).toFixed(1))
            .join(' / ')
    return b ? (type ? b.type : b.percent).join(' / ') : '—'
  }
  doc += table(
    ['Element', ...names],
    boxes.map(([s, k]) => [k, ...data.map((d, i) => get(d, i, s, k))]),
  )
  doc +=
    'Bounds include alpha and transforms. The v2 board reading includes the rotated paddle. In v1 the work surface was circular. Footer measures the entire visit parent in the preview and just the print in BARA. The map row measures its headline at the pantry marker.\n\n### Type · size / line height / tracking / weight · maximum width\n\n'
  doc += table(
    ['Element', ...names],
    boxes
      .filter(([, k]) => !['pizza', 'board', 'thumb', 'footer'].includes(k))
      .map(([s, k]) => [k, ...data.map((d, i) => get(d, i, s, k, true) + ' · ' + (d[s][k]?.max ?? '—'))]),
  )
  if (detail) {
    const { cols, drawer } = detail
    doc += '### Column and spacing check\n\n'
    doc +=
      '[Measured v2 grid and drawer](parity/v2/details.json). The menu has ' +
      cols.left.toFixed(1) +
      ' px outer gutters, ' +
      cols.width.toFixed(1) +
      ' px columns, ' +
      cols.gap +
      ' between columns, ' +
      cols.plate +
      ' px plates and a ' +
      drawer.width +
      ' px drawer. Actual group width is ' +
      cols.block.toFixed(1) +
      ' px.\n\n'
    const gap = (a, b) => (a && b ? (b.rect[1] - a.rect[1] - a.rect[3]).toFixed(1) : '—')
    doc += table(
      ['Vertical distance in px', ...names],
      [
        ['Header bottom to name', ...data.map((d) => gap(d.start.header, d.start.headline))],
        ['Name bottom to pizza', ...data.map((d) => gap(d.start.headline, d.start.pizza))],
        [
          'Order button to lower edge',
          ...data.map((d) => (d.viewport.height - d.start.cta.rect[1] - d.start.cta.rect[3]).toFixed(1)),
        ],
        ['Method title to first step', ...data.map((d) => gap(d.basil.method, d.basil.step))],
      ],
    )
    doc +=
      'Negative space values indicate overlap of the measured bounds. The local sweep logs include exact target and actual offsets for the [preview](' +
      path('reference', 'pins/') +
      '.json), [v1](' +
      path('before', 'pins/') +
      '.json) and [v2](' +
      path('v2', 'pins/') +
      '.json).\n\n'
  }
  doc +=
    '### Step changes during wheel travel\n\nFirst observed scroll position for each step. Step 1 is already active before entry. Sampling and smoothing can shift later readings by about one wheel increment. The phone preview exposes step state without showing its rail.\n\n'
  doc += table(
    ['Stage', ...names],
    Array.from({ length: 8 }, (_, j) => [j + 1, ...data.map((d) => d.steps[j]?.[0] ?? '—')]),
  )
  doc +=
    '<details><summary>Page samples at matching percentages</summary>\n\n' +
    shots(
      Array.from({ length: 101 }, (_, i) => String(i).padStart(2, '0')).filter((k) =>
        data.some((d) => d.frames[frameKey(k)]),
      ),
    ) +
    '</details>\n\n'
  for (const [title, ...ids] of scenes.filter(([n]) => n !== 'Menu')) {
    if (!pin[0]?.[ids[0]]) continue
    doc +=
      '<details><summary>' +
      title +
      ' · local 2% samples</summary>\n\n' +
      table(
        ['Travel', ...names],
        Array.from({ length: 51 }, (_, j) => [
          j * 2 + '%',
          ...phases.map((phase, i) => {
            const m = pin[i]?.[ids[i]]?.[j]
            return m
              ? '[' + m[2] + ' px](' + path(phase, 'pins/') + '-' + ids[i] + '-' + j * 2 + '.jpg)'
              : '—'
          }),
        ]),
      ) +
      '</details>\n\n'
  }
}
doc += `## Reading the differences

| Scene | Before | Revision and remaining variation |
| --- | --- | --- |
| Navigation | Full-width bar with left logo throughout | Centered mark over the hero, then 810 px maximum floating kraft bar after 80 px. Gutters scale from 20 px to 2.22vw. Narrow screens use a menu button. BARA retains four anchor links and an order count. |
| Selection | Fully visible pizza on cream, lower counter and separate menu | Lower crop on a colored field, four arc selectors, side controls and bottom pill. Header, title and CTA positions are tabulated above. Fraunces needs more horizontal space for Indonesian names. Props sit outside the composition on phones. |
| Menu | Independent list, pointer-following image | Shared 170svh pin. Paper fades in at 15–65%, grid rises at 25–94%, pizza moves to the measured plate through 78%. Four equal columns with 3vw gaps and 6vw gutters become two with 2vw gaps on mobile. BARA keeps quick add and detail links. |
| Method | 700svh of travel with a left rail | 1000svh with a horizontal rail, 66/32 heading and caption split, 2.2svh rail gap and centered preparation area. The phone keeps a number strip above the board for direct input. The phone paddle preserves a gap below the additional number strip. |
| Packing | Red split with a short title | 420svh. Box at left, text and live cart at right in a third of the frame. Stack on phones. BARA keeps a moving band and a drawer action. |
| Pantry | Illustrated Bali with a single list | Natural height with a central map and two wings of four. Two columns below on phones, visible location card and focusable pins. The island, connections and ingredient spacing differ with geography. |
| Visit | Ordinary visit section and a one-time fold | 110svh travel. Visit information fades as the kraft lid opens from its bottom edge. BARA prints its own mark and navigation on the inside. |

## Interaction and timing

| Interaction | Preview observation | BARA |
| --- | --- | --- |
| Swap | Roughly 310 ms title, 420 ms controls, 600 ms thumbnails, 1.1 s pizza. Faster text on touch. | Shared trigger on click, swipe or arrows. 460 ms roll, 600 ms tones and thumbnails, 1.08 s pizza. Ease-out (0.22, 1, 0.36, 1). Quick reversals start immediately. |
| Add and drawer | Dim backdrop and right sheet, near full width on touch. A distinct flight path was not measurable. | 680 ms curved thumbnail with (0.65, 0, 0.35, 1) then a trapped dialog, Escape and restored focus. The item commits immediately. |
| Plate and pin | No distinct following image observed. 150–250 ms feedback on ingredient controls, no separate mobile map pin. | Plate turns on hover and focus, spring follows the mouse. Paired map and list select in both directions on hover, tap and focus. 200–250 ms marker feedback. |
| Steps | Sampled boundaries in the timing study. Progress reverses continuously. | Same thresholds at 0, 13.5, 22, 29.3, 37.3, 45.3, 53.3 and 73.1%. Cheese drops every 0.64%, basil every 0.9%. Four cuts start at 74.7% at 4.9% intervals. Reverses on the same path. |
| Box | Pizza over tray near 16%, seated at 30%, closing around 48%. | Drop at 1–32%, hinge at 31–51%, seal and impact at 55–65%, hold through release. The band speeds up with absolute scroll velocity. No exact preview velocity coefficient established. |
| Lid | Reversible 1.1 viewport hold with short ease-in-out details. | 8–85% hinge controlled by distance, then a readable hold. Static footer and manual cooking steps under reduced motion. |

The measurements describe visible behavior. Easing and timing in the preview are estimates where a transition could only be sampled. Product names, map geometry, brand artwork and order controls remain specific to BARA.
`
writeFileSync('docs/PARITY.md', doc)
