import { type Point } from '../world/model'
import { mix } from '../world/random'
import { type Theme } from '../world/themes'
import { ramps } from './footing'
import { box, type Pen } from './pixels'
import type { Plot } from './plots'

/** Continue the bridge around the front of the building. Follow the
 * sill until the corner, then grade the walk to meet the end posts. */
export function landing(p: Pen, lot: Plot, [a, b]: Point, theme: Theme) {
  const { level, first, last, rise, solid } = lot
  const timber = lot.prop.kind === 'harbor'
  const colors = timber ? ramps[theme].beam : ramps[theme].stone
  const corner = a < first ? first : last
  const side = Math.sign(a - corner)
  for (let u = Math.min(first - 2, a); u <= Math.max(last + 2, a); u++) {
    const along = Math.max(0, (u - corner) * side)
    const t = along / Math.max(1, Math.abs(a - corner))
    const start = along ? level(corner) : level(u)
    const top = Math.round(mix(start - 2, b - 3, t))
    const front = Math.round(mix(start + rise + 4, b + 3, t))
    for (let v = top; v <= front + 2; v++) {
      if (!solid(u, v)) continue
      const i = u + 2 * v,
        j = u - 2 * v
      const seam = timber ? i % 6 === 0 : i % 8 === 0 || j % 8 === 0
      const tone = timber ? (i % 6 === 1 ? 5 : 3) : 4
      const face = timber && (u - first + 2) % 9 < 2 ? 1 : 2
      const ink = v === front + 2 ? 0 : v === front + 1 ? face : v === front ? 5 : seam ? 2 : tone
      box(p, u, v, 1, 1, colors[ink])
    }
  }
}

/** A jetty with two sunken piles at its tip. Its first plank overlaps
 * the boardwalk, whichever way the bridge approaches the boathouse. */
export function jetty(p: Pen, lot: Plot, [x, y]: Point, theme: Theme) {
  const beam = ramps[theme].beam
  const end = y + 13
  for (let i = -6; i <= 6; i++) {
    const top = lot.level(x + i) + lot.rise + 3
    for (let v = top; v <= end + 2; v++) {
      const row = (end - v) % 3
      const tone = v > end || Math.abs(i) === 6 ? 0 : row === 2 ? 2 : row === 1 ? 5 : 4
      if (lot.solid(x + i, v)) box(p, x + i, v, 1, 1, beam[tone])
    }
  }
  for (const i of [-6, 5]) {
    box(p, x + i - 1, end - 3, 3, 7, beam[0])
    box(p, x + i - 1, end - 2, 2, 5, beam[2])
    box(p, x + i - 1, end - 3, 2, 2, theme === 'neon' ? '#33e5fa' : beam[5])
    box(p, x + i - 1, end - 3, 1, 1, beam[6])
  }
}
