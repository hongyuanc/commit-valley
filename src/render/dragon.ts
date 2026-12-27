import { dragonPosition } from '../world/discovery'
import type { Point } from '../world/model'
import type { Theme } from '../world/themes'
import { sheets } from './artwork'
import { box, type Pen } from './pixels'

const wing = [0, 0, 1, 2, 3, 3, 2, 1]

/** Two depth passes for one orbit. All four poses share a fixed shoulder
 * and nose so the animal can glide between wingbeats without drifting. */
export function dragon(p: Pen, seat: Point, t: number, behind: boolean, theme: Theme) {
  const { x, y, behind: far } = dragonPosition(seat, t)
  if (far !== behind) return
  const travel = far ? 1 : -1
  p.save()
  p.translate(x, y)
  p.scale(-travel, 1)
  const frame = wing[Math.floor(t * 12) % wing.length]
  p.drawImage(sheets[theme].flight, frame * 34, 0, 34, 37, -17, -19, 34, 37)
  for (let i = 0; i < 3; i++) {
    const f = (t * 2 + i / 3) % 1
    const a = 15 + 12 * f
    const b = Math.sin(i + t * Math.PI) * 3 + f * 6
    if (f < 0.8)
      box(
        p,
        a,
        b,
        f < 0.3 ? 2 : 1,
        1,
        theme === 'neon'
          ? i === 0
            ? '#89faff'
            : '#ff66c9'
          : theme === 'sakura'
            ? i === 0
              ? '#ffebad'
              : '#ff8994'
            : i === 0
              ? '#fff4a6'
              : '#ffab3f',
      )
  }
  p.restore()
}
