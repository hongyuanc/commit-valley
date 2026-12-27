import type { Theme } from '../world/themes'
import type { Identity } from '../world/identity'
import type { Point } from '../world/model'
import { badge } from './pennants'
import { box, line, oval, type Pen } from './pixels'

const hull = ['#39293e', '#733537', '#ba5632', '#eb9846', '#ffda78']

function ferry(
  p: Pen,
  x: number,
  y: number,
  theme: 'neon' | 'sakura',
  phase: number,
  emblem: Identity['emblem'],
) {
  const neon = theme === 'neon'
  const dark = neon ? '#1b1738' : '#4f2d3c'
  const beam = neon ? '#42f7ff' : '#ffbd50'
  const top = y - 11
  for (let j = 0; j < 8; j++) {
    const half = 20 - j
    box(p, x - half, y - 7 + j, 2 * half, 1, dark)
    if (j === 2 || j === 5)
      box(
        p,
        x - half + 1,
        y - 7 + j,
        2 * half - 2,
        1,
        j === 2 ? beam : neon ? '#dc418d' : '#c85b38',
      )
  }
  if (neon) {
    // A commuter launch with a raised cabin and a rear drive.
    for (let j = 0; j < 8; j++) {
      box(p, x - 10, top - 6 + j, 17 + j, 1, dark)
      box(p, x - 9, top - 6 + j, 15 + j, 1, j < 3 ? '#7477ad' : '#363463')
      if (j >= 3 && j < 6) box(p, x + 1, top - 6 + j, 5 + j, 1, beam)
    }
    box(p, x - 11, top - 8, 18, 3, '#242552')
    box(p, x - 10, top - 7, 16, 1, '#f052bc')
    box(p, x - 8, top - 14, 2, 7, '#25203e')
    box(p, x - 8, top - 15, 2, 2, '#ff4b73')
    box(p, x - 19, y - 13, 6, 7, '#464371')
    box(p, x - 18, y - 12, 4, 2, '#feb55e')
    box(p, x - 23 - Math.round(Math.sin(phase * 12) * 2), y - 4, 7, 1, '#d2ffff')
    badge(p, x - 5, top - 2, emblem, '#ffe59b')
  } else {
    // River skiff under a red battened sail.
    box(p, x - 2, y - 35, 2, 29, dark)
    box(p, x - 2, y - 35, 1, 27, '#ffcf6a')
    for (let j = 0; j <= 21; j++) {
      const w = Math.floor(10 + j * 0.48)
      const u = x - 5 - Math.round(3 * Math.sin(j / 7 + Math.sin(phase * 3) * 0.4))
      box(p, u, y - 32 + j, w, 1, j % 5 === 0 ? dark : j % 5 === 1 ? '#ff9b5a' : '#c63e2b')
      box(p, u + w - 1, y - 32 + j, 1, 1, '#97303d')
    }
    badge(p, x - 1, y - 20, emblem, '#fff2ca')
    line(p, [x - 16, y - 9], [x - 2, y - 34], dark)
    line(p, [x + 1, y - 34], [x + 17, y - 8], dark)
    box(p, x - 15, y - 13, 5, 6, dark)
    box(p, x - 14, y - 12, 3, 4, '#ff9647')
  }
  for (let i = 0; i < 5; i++)
    box(
      p,
      x - 20 + i * 8 + Math.sin(i + phase * 4) * 3,
      y + 1 + (i % 2),
      5,
      1,
      i % 2 ? beam : '#dcffff',
    )
}

/** Carved clinker hull with one square-rigged sail and a little jib. */
export function boat(
  p: Pen,
  [cx, cy]: Point,
  { dyes, emblem }: Identity,
  phase: number,
  theme: Theme,
) {
  const x = cx + Math.round(11 + Math.cos(phase) * 13)
  const y = cy + Math.round(6 + Math.sin(phase * 2) * 3)
  // Broken reflections behind the keel.
  oval(p, x + 1, y, 21, 4, '#124c7a99')
  for (let i = 0; i < 8; i++) {
    const dx = Math.round(Math.cos(phase * 3 + i * 1.4) * 3)
    const size = 12 - i
    box(p, x - size + dx, y + 3 + i * 2, size * 2 - i, 1, i % 3 === 2 ? '#88dada' : '#4dc5d5')
  }
  const v = y + Math.round(Math.sin(phase * 5) * 0.85)
  if (theme !== 'meadow') return ferry(p, x, v, theme, phase, emblem)
  line(p, [x - 19, v - 6], [x, v - 34], hull[1])
  line(p, [x, v - 34], [x + 16, v - 7], hull[1])
  box(p, x - 1, v - 39, 3, 36, hull[0])
  box(p, x, v - 38, 1, 34, hull[3])
  box(p, x - 1, v - 40, 2, 2, hull[4])
  // Forked pennant.
  for (let i = 0; i < 13; i++) {
    const h = Math.round((Math.sin(i * 0.45 - phase * 4) * i) / 11)
    const u = x + 1 + i
    box(p, u, v - 38 + h, 1, 5, hull[0])
    box(p, u, v - 37 + h, 1, 3, i === 2 ? '#ffed7b' : dyes[i % 7 < 4 ? 1 : 0])
    if (i > 10) box(p, u, v - 36 + h, 1, 1, '#f6b360')
  }
  for (let i = -18; i <= 17; i++) {
    const w = 18 - Math.abs(i)
    const j = Math.round(Math.abs(i) * 0.2)
    const u = x + i
    const bottom = v - Math.round(j * 0.5)
    if (w < 1) continue
    const h = Math.min(w + 1, 6)
    box(p, u, bottom - h - j - 1, 1, h + j + 2, hull[0])
    box(p, u, bottom - h - j, 1, h + j - 1, hull[i >= 6 ? 1 : 2])
    box(p, u, bottom - h - j, 1, 1, hull[4])
    if (w > 3) box(p, u, bottom - 2, 1, 1, i % 5 === 0 ? hull[0] : hull[3])
  }
  // The sail bellies towards the bow and curls up at the foot.
  const gust = Math.sin(phase * 3)
  for (let j = 0; j < 23; j++) {
    const f = j / 22
    const bend = Math.sin(Math.PI * f)
    for (const d of [-1, 1]) {
      const width = Math.round(f * (d === 1 ? 13 : 16) + (d === 1 ? 4 : 2) * bend)
      for (let i = 1; i <= width; i++) {
        const u = x + d * (1 + i + Math.round(gust * bend))
        const z = v - 33 + j + Math.round(i * 0.18)
        const edge = i === width || j === 22
        const stripe = j >= 18 && j <= 20
        const fabric =
          i < 3 || i >= width - 2 || j === 21 ? '#efb766' : d === 1 ? '#ffe6a5' : '#fff8d7'
        box(p, u, z, 1, 1, edge ? hull[1] : stripe ? dyes[d === 1 ? 0 : 1] : fabric)
      }
    }
  }
  badge(p, x - 7 + Math.round(gust), v - 18, emblem, dyes[0])
  for (const i of [-1, 1]) {
    const u = x + 17 * i
    box(p, u - 1, v - 10, 3, 5, hull[0])
    box(p, u - 1, v - 11, 3, 2, hull[4])
    box(p, u - 4, y + 1, 8, 1, '#d6ffff')
  }
  box(p, x - 8, y + 3, 10, 1, '#a8edf4')
}

/** A fisherman sits at the end of the longest jetty. */
export function angler(p: Pen, [cx, cy]: Point, rx: number, phase: number, theme: Theme) {
  const x = cx + rx - 24,
    y = cy + 7
  const bob = Math.round(Math.sin(phase * 4))
  const end: Point = [x - 14, y - 16 + bob]
  line(p, end, [x - 17, y + 6 + bob], '#fff6dc')
  line(p, [x - 3, y - 6], end, '#442f39')
  line(p, [x - 3, y - 7], [x - 12, y - 15 + bob], '#dc9950')
  box(p, x - 18, y + 7 + bob, 4, 1, '#bff6f1')
  box(p, x - 18, y + 5 + bob, 3, 2, '#e94330')
  box(p, x - 18, y + 4 + bob, 3, 1, '#fff5c9')
  box(p, x - 4, y - 1, 6, 2, hull[0])
  box(p, x - 4, y, 2, 3, hull[1])
  box(p, x - 3, y - 7, 6, 7, hull[0])
  box(p, x - 2, y - 6, 4, 5, '#3162b0')
  box(p, x - 4, y - 5, 5, 2, '#59b6c3')
  box(p, x - 5, y - 5, 2, 2, '#ffbc6b')
  box(p, x - 3, y - 11, 6, 5, hull[0])
  box(p, x - 3, y - 9, 4, 3, '#ffc77a')
  box(p, x - 3, y - 9, 1, 1, hull[0])
  if (theme === 'neon') {
    box(p, x - 3, y - 12, 6, 6, '#261a41')
    box(p, x - 3, y - 10, 5, 2, '#15dfec')
    box(p, x - 2, y - 13, 4, 1, '#fb6eb8')
    return
  }
  oval(p, x, y - 11, 5, 1, hull[1])
  oval(p, x, y - 12, 5, 1, hull[4])
  box(p, x - 2, y - 15, 5, 4, hull[3])
  box(p, x - 2, y - 13, 5, 1, '#ae3a2d')
  box(p, x - 2, y - 15, 4, 1, '#fff197')
}
