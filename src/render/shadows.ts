import type { Plot } from './plots'
import { frames } from '../art/atlas'
import type { Theme } from '../world/themes'
import type { Prop } from '../world/model'
import { box, oval, type Pen } from './pixels'

/** The first row below each wall is darkest. Extend the footprint one
 * short step down the slope, keeping the screen light at top left even
 * when the valley faces the other way. Never cast a shadow onto sky. */
export function shadow(
  p: Pen,
  { kind, at: [x, y] }: Prop,
  mirrored: boolean,
  theme: Theme,
  plot?: Plot,
) {
  const [, , w, h] = frames[kind]
  const dx = mirrored ? -1 : 1
  const shade = theme === 'neon' ? '#130f347d' : theme === 'sakura' ? '#59345f50' : '#25446748'
  const footShade = theme === 'neon' ? '#140d31b0' : theme === 'sakura' ? '#44284860' : '#283c464e'
  p.save()
  p.globalCompositeOperation = 'source-atop'
  if (plot) {
    const { first, last, level, rise } = plot
    const width = last - first + 1
    const reach = Math.min(Math.ceil(h * 0.27), Math.ceil(width * 0.52))
    const start = mirrored ? last : first
    // Sweep the projected foundation downhill. Follow the silhouette at
    // every offset so that the shadow also touches recessed doorways.
    for (let i = 0; i < width + reach; i++) {
      const u = start + i * dx
      const tail = Math.max(0, i - width + 1)
      const v = level(u)
      const low = tail
        ? level(start + (width - 1) * dx) + Math.floor(tail / 2) - Math.min(6, reach - tail)
        : v
      const end = Math.min(i, reach)
      const bottom = level(u - end * dx) + Math.floor(end / 2) + rise
      if (bottom >= low) box(p, u, low, 1, bottom - low + 1, shade)
      if (!tail) box(p, u, v + rise, 1, 2, footShade)
    }
  } else {
    const broad = kind === 'peak' || kind === 'crag' || kind === 'boulder'
    const r = Math.max(2, Math.round(w * (broad ? 0.43 : 0.33)))
    const depth = Math.max(1, Math.round(r * 0.43))
    const base = y - (broad ? depth : 0)
    oval(p, x + dx * Math.round(h * 0.14), base + 1, r, depth, shade)
    oval(p, x, base, Math.round(r * 0.64), Math.max(1, depth - 1), footShade)
  }
  p.restore()
}
