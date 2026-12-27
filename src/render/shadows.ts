import { frames } from '../art/atlas'
import { foundations } from '../art/foundations'
import type { Prop } from '../world/model'
import { box, oval, type Pen } from './pixels'

/** The first row below each wall is darkest. Extend the footprint one
 * short step down the slope, keeping the screen light at top left even
 * when the valley faces the other way. Never cast a shadow onto sky. */
export function shadow(p: Pen, { kind, at: [x, y] }: Prop, mirrored: boolean) {
  const [, , w, h] = frames[kind]
  const dx = mirrored ? -1 : 1
  const edge = foundations[kind]
  p.save()
  p.globalCompositeOperation = 'source-atop'
  if (edge) {
    const length = edge.length - 1
    const reach = Math.min(Math.round(h * 0.14), Math.round(length * 0.2))
    const rise = Math.ceil(reach * 0.48)
    // Sweep once, from the sunlit end. Shade each pixel at most once
    // per layer, including around bay windows and the ends of steps.
    const foot = (i: number) => y - edge[mirrored ? length - i : i + 1]
    const start = x + edge[0] + (mirrored ? length - 1 : 0)
    for (let i = 0; i < length + reach; i++) {
      const u = start + i * dx
      const v = foot(Math.min(i, length - 1))
      const far = foot(Math.max(0, i - reach))
      const tail = Math.max(0, i - length + 1)
      const bottom = Math.max(v + 1, far + rise)
      const top = i < length ? v : v - Math.max(0, rise * 2 - tail)
      if (i > 0) box(p, u, top, 1, bottom - top, '#25446748')
      if (i < length) box(p, u, v, 1, i < 3 ? 1 : 2, '#283c464e')
    }
  } else {
    const broad = kind === 'peak' || kind === 'crag' || kind === 'boulder'
    const r = Math.max(2, Math.round(w * (broad ? 0.43 : 0.33)))
    const depth = Math.max(1, Math.round(r * 0.43))
    const base = y - (broad ? depth : 0)
    oval(p, x + dx * Math.round(h * 0.14), base + 1, r, depth, '#25446742')
    oval(p, x, base, Math.round(r * 0.64), Math.max(1, depth - 1), '#25384352')
  }
  p.restore()
}
