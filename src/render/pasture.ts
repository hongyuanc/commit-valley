import type { Point } from '../world/model'
import { box, oval, type Pen } from './pixels'

// Draw the wool and face separately so a grazing sheep can lift its head.
const fleece = [
  '   dd dd   ',
  '  dwwdwwd  ',
  ' dwwwwwwwd ',
  'dwwwwwwwcd ',
  'dwcwwcwccd ',
  ' dcccccsgd ',
  '  dsgsgdd  ',
  '  d d d d  ',
]
const face = ['  ddd  ', ' dwwwd ', 'dbbbgbd', ' dbrbd ', '  ddd  ']
const wool: Record<string, string> = {
  d: '#4a3642',
  w: '#fffde2',
  c: '#fadba1',
  s: '#c48e72',
  g: '#987877',
  b: '#98634e',
  r: '#40293b',
}

function pixels(p: Pen, rows: string[], x: number, y: number, direction: number) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const color = wool[row[i]]
      if (color) box(p, x + i * direction, y + j, 1, 1, color)
    }
  })
}

export function grazing(p: Pen, flock: Point[], time: number) {
  for (const [x, y] of flock) {
    const d = (x + y) % 2 === 0 ? 1 : -1
    const phase = (time + (x * 0.14 + y * 0.35)) % 6
    const lift =
      phase < 1.8 ? 0 : phase < 2 || phase > 5.8 ? 1 : phase < 2.14 || phase > 5.68 ? 2 : 3
    oval(p, x + 1, y, 6, 1, '#22454766')
    pixels(p, fleece, x - 5 * d, y - 7, d)
    pixels(p, face, x + d, y - 8 + lift, d)
  }
}
