import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import { join } from 'node:path'
const staging = fs.mkdtempSync(join(os.tmpdir(), 'bara-compare-'))

const labels = [
  ['Carousel', 'next-before'],
  ['Menuju oven', 'method', 0.63],
  ['Potong', 'method', 0.85],
  ['Kotak', 'order', 0.27],
  ['Cap', 'order', 0.7],
  ['Peta', 'pantry', 0.5],
  ['Footer', 'last'],
]
for (const device of ['desktop', 'mobile']) {
  const small = device === 'mobile'
  const width = small ? 224 : 480
  const sheet = []
  for (const side of ['reference', 'build']) {
    const data = JSON.parse(fs.readFileSync('docs/' + side + '/' + device + '.json'))
    const positions = data.frames.filter(([f]) => /-\d{2,3}\.png$/.test(f))
    const frames = []
    for (const [label, id, target] of labels) {
      let frame
      if (id === 'last') frame = positions.at(-1)
      else if (!target) frame = data.frames.find(([f]) => f.includes(id))
      else {
        const sectionId = side === 'reference' ? id : { method: 'cara', order: 'kotak', pantry: 'bahan' }[id]
        const section = data.layout.sections.find((s) => s.id === sectionId)
        const y = section.y + (section.height - data.viewport.height) * target
        frame = positions.reduce((best, row) => (Math.abs(row[1] - y) < Math.abs(best[1] - y) ? row : best))
      }
      // Screenshot timestamps mark the end of encoding. Use the settled part of
      // longer holds, and the first view of the map on the narrow screen.
      let lead = 0.12
      if (side === 'reference' && !small) {
        if (id === 'last') lead = 3.1
        if (id === 'pantry') lead = 2.17
        if (id === 'next-before') lead = 3.4
      }
      if (id === 'pantry' && small) lead = side === 'reference' ? 1.35 : 1.12
      const timestamp = Math.max(0, frame[2] / 1000 - lead)
      const out = staging + '/' + device + '-' + side + '-' + id + '-' + (target ?? 0) + '.jpg'
      execFileSync('ffmpeg', [
        '-hide_banner',
        '-loglevel',
        'error',
        '-y',
        '-threads',
        '2',
        '-ss',
        String(timestamp),
        '-i',
        'docs/' + side + '/video/' + device + '.webm',
        '-frames:v',
        '1',
        '-vf',
        'scale=' + width + ':-2',
        '-q:v',
        '2',
        out,
      ])
      frames.push(out)
      console.log(device, side, label, frame[0], timestamp.toFixed(1))
    }
    sheet.push(frames)
  }
  const pairs = sheet[0].flatMap((path, i) => [path, sheet[1][i]])
  execFileSync('magick', [
    'montage',
    ...pairs,
    '-tile',
    small ? '4x' : '2x',
    '-background',
    '#fff',
    '-geometry',
    '+2+2',
    '-quality',
    '88',
    'docs/build/compare-' + device + '.jpg',
  ])
}
