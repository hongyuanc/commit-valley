import { signal } from './streets'
import type { Theme } from '../world/themes'
import { frames, type Sprite } from '../art/atlas'
import type { Prop } from '../world/model'
import { box, type Pen } from './pixels'

const shops = new Set<Sprite>([
  'inn',
  'bakery',
  'market',
  'forge',
  'smithy',
  'cottage',
  'gables',
  'hall',
  'homestead',
  'cabin',
  'camp',
  'thatch',
])

/** Wrought brass hooks at the edges of eaves. The little lamps brighten
 * in sequence, each with its own fixed phase around the twelve-second loop. */
export function lantern(p: Pen, { kind, at: [u, v] }: Prop, t: number, theme: Theme) {
  if (!shops.has(kind)) return
  const width = frames[kind][2]
  const x = u + Math.floor(width * 0.36),
    y = v - 9
  const phase = t * Math.PI * 2 + x * 0.5
  const sway = Math.round(Math.sin(phase * 0.5) * 0.75)
  const flicker = Math.cos(phase) + 0.4 * Math.sin(phase * 4)
  if (theme !== 'meadow') {
    box(p, x - 3, y - 5, 5, 1, theme === 'neon' ? '#17102c' : '#582a3b')
    box(p, x, y - 5, 1, 3, '#421b39')
    return signal(p, theme === 'neon' ? x : x + sway, y, theme, flicker > 0)
  }
  const iron = '#492d36'
  box(p, x - 3, y - 5, 5, 1, iron)
  box(p, x, y - 5, 1, 3, iron)
  const cx = x + sway
  box(p, cx - 1, y - 3, 3, 6, iron)
  box(p, cx - 2, y - 2, 5, 4, iron)
  box(p, cx - 1, y - 2, 3, 4, '#ea6325')
  box(p, cx - 1, y - 2, 2, 3, '#ffbb32')
  box(p, cx, y - 1, 1, flicker > 0 ? 2 : 1, '#fff6b1')
}
