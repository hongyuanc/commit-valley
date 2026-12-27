import { frames, type Sprite } from '../art/atlas'
import type { Prop } from '../world/model'
import { box, oval, type Pen } from './pixels'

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
export function lantern(p: Pen, { kind, at: [u, v] }: Prop, t: number) {
  if (!shops.has(kind)) return
  const width = frames[kind][2]
  const x = u + Math.floor(width * 0.38),
    y = v - 9
  const phase = t * Math.PI * 2 + x * 0.5
  const sway = Math.round(Math.sin(phase * 0.5) * 0.75)
  const flicker = Math.cos(phase) + 0.4 * Math.sin(phase * 4)
  const iron = '#492d36'
  box(p, x - 5, y - 7, 7, 2, iron)
  box(p, x - 4, y - 7, 5, 1, '#ffbb43')
  box(p, x, y - 9, 1, 6, iron)
  box(p, x, y - 8, 1, 2, '#f6b43c')
  const cx = x + sway
  box(p, cx - 1, y - 5, 3, 9, iron)
  box(p, cx - 2, y - 4, 5, 7, iron)
  box(p, cx - 3, y - 3, 7, 5, iron)
  box(p, cx - 1, y - 4, 3, 1, '#ef8225')
  box(p, cx - 2, y - 3, 5, 5, '#c54623')
  box(p, cx - 1, y - 3, 3, 5, '#ff8c20')
  box(p, cx - 1, y - 2, 3, 3, '#ffdc44')
  box(p, cx, y - 2, 1, flicker > 0 ? 3 : 2, '#fff8bd')
  box(p, cx - 1, y + 2, 3, 1, '#f78a21')
  oval(p, cx, y - 1, flicker > 0.4 ? 7 : 6, 5, '#ffbd282a')
  if (flicker > 0.8) box(p, cx - 2, y - 3, 2, 1, '#fffde0')
}
