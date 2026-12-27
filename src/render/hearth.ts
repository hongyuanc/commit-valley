import type { Theme } from '../world/themes'
import type { Point } from '../world/model'
import { box, oval, line, type Pen } from './pixels'

const flames = ['#9b3228', '#e34c21', '#ff8c21', '#ffcb36', '#fff8ae']

/** Stone ring, split logs, and five little tongues of fire. */
export function campfire(p: Pen, [x, y]: Point, t: number, theme: Theme) {
  if (theme === 'neon') return reactor(p, x, y, t)
  oval(p, x + 2, y + 1, 12, 5, '#37374770')
  oval(p, x, y, 10, 4, '#553441')
  oval(p, x, y, 9, 3, '#9c4826')
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    const u = x + Math.round(Math.cos(a) * 9),
      v = y + Math.round(Math.sin(a) * 4)
    oval(p, u, v, 2, 1, '#534357')
    box(p, u - 2, v - 1, 3, 2, '#96808b')
    box(p, u - 2, v - 1, 2, 1, '#eacc91')
  }
  for (const dir of [1, -1]) {
    for (let j = -1; j <= 2; j++)
      line(
        p,
        [x - 6, y + dir * 2 + j],
        [x + 6, y - dir * 2 + j],
        ['#592738', '#f2a63d', '#a94923', '#682d2b'][j + 1],
      )
  }
  for (let i = -5; i <= 5; i++) {
    const h =
      10 -
      Math.abs(i) * 1.3 +
      Math.sin(t * Math.PI * 4 + i) * 1.6 +
      Math.cos(i * 2 + t * Math.PI * 3) * 1.4
    for (let j = 0; j < h; j++) {
      const u = x + i + Math.round((Math.sin(t * Math.PI * 3 + j * 0.5) * j) / 9)
      const shade = Math.max(0, Math.min(4, Math.floor(5.75 - j * 0.36 - Math.abs(i) * 0.72)))
      box(p, u, y - j - 1, 1, 1, flames[shade])
    }
  }
  for (let i = 0; i < 5; i++) {
    const f = (t + i * 0.317) % 1
    box(
      p,
      x - 3 + i + Math.sin(f * 9 + i) * 2 + f * 3,
      y - 7 - f * 13,
      1,
      1,
      f > 0.5 ? '#fff4b3' : '#ffbd36',
    )
  }
}

function reactor(p: Pen, x: number, y: number, t: number) {
  const pulse = Math.PI * t
  oval(p, x, y, 11, 5, '#161432')
  oval(p, x, y - 1, 10, 4, '#595283')
  oval(p, x, y - 2, 8, 3, '#18dcee')
  oval(p, x, y - 2, 7, 2, '#23467f')
  for (const dx of [-8, 8]) {
    box(p, x + dx - 1, y - 8, 3, 8, '#1d1a35')
    box(p, x + dx - 1, y - 8, 2, 2, '#ff70b4')
  }
  const cy = y - 12 + Math.round(Math.sin(pulse))
  for (let i = -6; i <= 6; i++) {
    const width = 5 - Math.floor(Math.abs(i) * 0.83)
    box(p, x - width, cy + i, 2 * width + 1, 1, '#42fbff')
    if (width > 1) box(p, x - width + 1, cy + i, 2 * width - 1, 1, i < 0 ? '#468bff' : '#3457be')
  }
  line(p, [x, cy - 5], [x, cy + 5], '#cfffff')
  line(p, [x - 4, cy], [x + 4, cy], '#cfffff')
  for (let j = 0; j < 5; j++) {
    const u = (t * 0.5 + j / 5) % 1
    box(p, x + Math.cos(u * 2 * Math.PI) * 7, y - 3 - 16 * u, 1, 1, '#caffff')
  }
}
