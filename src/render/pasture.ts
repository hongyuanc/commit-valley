import type { Theme } from '../world/themes'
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

const herd = {
  meadow: { body: fleece, head: face, colors: wool },
  sakura: {
    body: [
      ' d    d    ',
      'dwd  ddd   ',
      ' dbddddddd ',
      'dbbwwbwbbbd',
      'dbbbbbbbbd ',
      ' dscccssd  ',
      ' d d  d d  ',
      ' d d  d d  ',
    ],
    head: ['d    d ', 'dbddbd ', ' dbbbd ', ' dbdrbd', '  dwwd ', '   dd  '],
    colors: { ...wool, b: '#ce6e36', s: '#924731', c: '#fee4a7' },
  },
  neon: {
    body: [
      '    ddd    ',
      ' dddgdddd  ',
      'dwwwwwwwwd ',
      'dwcccdddcd ',
      'dwcggdddcd ',
      ' dcccccdd  ',
      ' ddd  ddd  ',
      ' dgd  dgd  ',
    ],
    head: [' ddddd ', 'dwwwwcd', 'ddggggd', 'dccddcd', ' ddddd '],
    colors: { ...wool, d: '#161438', g: '#14fdff', w: '#eeebff', c: '#807ab8' },
  },
}
function pixels(
  p: Pen,
  rows: string[],
  x: number,
  y: number,
  direction: number,
  colors: Record<string, string>,
) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const color = colors[row[i]]
      if (color) box(p, x + i * direction, y + j, 1, 1, color)
    }
  })
}

export function grazing(p: Pen, flock: Point[], time: number, theme: Theme = 'meadow') {
  const { body, head, colors } = herd[theme]
  for (const [x, y] of flock) {
    const d = (x + y) % 2 === 0 ? 1 : -1
    const phase = (time + (x * 0.14 + y * 0.35)) % 6
    const lift =
      phase < 1.8 ? 0 : phase < 2 || phase > 5.8 ? 1 : phase < 2.14 || phase > 5.68 ? 2 : 3
    oval(p, x + 1, y, 6, 1, '#22454766')
    pixels(p, body, x - 5 * d, y - 7, d, colors)
    pixels(p, head, x + d, y - 8 + lift, d, colors)
  }
}
