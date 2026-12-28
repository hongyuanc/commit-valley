import type { Personal } from '../world/personal'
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

/** A fireside companion with a slow blink and a twelve-second idle loop. */
export function companion(
  p: Pen,
  x: number,
  y: number,
  t: number,
  theme: Theme,
  kind: Personal['companion'] = 'cat',
) {
  const rabbit = kind === 'rabbit'
  const fox = kind === 'fox'
  const neon = theme === 'neon'
  const dark = neon ? '#150f32' : '#4a2c33'
  const coat = rabbit
    ? '#fffbec'
    : fox
      ? '#e95822'
      : neon
        ? '#7385ff'
        : theme === 'sakura'
          ? '#fef3d8'
          : '#f18b35'
  const light = rabbit ? '#ffc3bd' : fox ? '#fff4d6' : neon ? '#67fcff' : '#ffe8a8'
  const stripe = neon ? '#32388e' : '#a84a28'
  oval(p, x + 1, y + 1, 11, 4, '#26344b66')
  oval(p, x, y, 10, 3, dark)
  oval(p, x, y, 9, 2, neon ? '#ef41b4' : '#b23940')
  const tail = Math.round(Math.sin(t * Math.PI) * 2)
  if (rabbit) oval(p, x + 6, y - 4, 2, 2, '#fffdfa')
  else
    for (let i = 0; i < (fox ? 9 : 6); i++) {
      const u = x + 5 + i,
        v = y - 2 - Math.round(((3 + tail) * i * i) / 25)
      if (fox) {
        oval(p, u, v, 2, 2, dark)
        oval(p, u, v, 1, 1, i > 5 ? light : coat)
        continue
      }
      box(p, u - 1, v - 1, 3, 3, dark)
      box(p, u, v, 1, 1, i > 3 ? light : coat)
    }
  oval(p, x + 1, y - 3, 5, 3, dark)
  oval(p, x + 1, y - 3, 4, 2, coat)
  if (kind === 'cat') for (const u of [x + 1, x + 3]) box(p, u, y - 5, 1, 2, stripe)
  box(p, x - 6, y - 1, 6, 1, light)
  const blink = t % 4 < 3.75
  for (const u of [x - 6, x - 1]) {
    if (rabbit) {
      const ear = y - 15 + Math.round(Math.sin(t * Math.PI + u))
      box(p, u, ear, 3, 9, dark)
      box(p, u + 1, ear + 1, 1, 7, light)
    }
    box(p, u, y - 10, 2, 4, dark)
    box(p, u, y - 9, 1, 2, coat)
  }
  box(p, x - 7, y - 8, 8, 6, dark)
  box(p, x - 6, y - 7, 6, 4, coat)
  box(p, x - 5, y - 4, 4, 2, light)
  for (const u of [x - 6, x - 3]) box(p, u, y - 5, 1, blink ? 2 : 1, neon ? light : dark)
}
