import { flyby, flightFrames } from './flyby'
import { FPS } from './ambient'
import type { Point } from '../world/model'
import type { Mooring } from '../world/islets'
import type { Theme } from '../world/themes'
import { sheets } from './artwork'
import { box, type Pen } from './pixels'

const wing = [0, 0, 1, 2, 3, 3, 2, 1]

/** Two depth passes for one orbit. All four poses share a fixed shoulder
 * and nose so the animal can glide between wingbeats without drifting. */
export function dragon(
  p: Pen,
  seat: Point,
  t: number,
  behind: boolean,
  theme: Theme,
  age = 0,
  dock?: Mooring | null,
) {
  const { x, y, behind: far, scale } = flyby(seat, t, age, dock)
  if (far !== behind) return
  const travel = far ? 1 : -1
  if (age > 0 && age < flightFrames) {
    const [rim, core] =
      theme === 'neon'
        ? ['#fa68de', '#99ffff']
        : theme === 'sakura'
          ? ['#f85c96', '#fff7cc']
          : ['#ff8a27', '#fffba5']
    // Sample past positions, not past renders. Scrubbing and GIF palette
    // sampling can request these frames in any order.
    for (let i = 1; i <= 56; i++) {
      const lag = i / 10
      if (lag > age || lag > flightFrames - age) break
      const a = flyby(seat, t - lag / FPS, age - lag, dock)
      if (a.behind !== behind) break
      const size = behind ? 1 : i < 20 ? 3 : i < 40 ? 2 : 1
      const dy = Math.sin(i * 0.49 + age) * i * 0.37
      const cx = a.x + travel * Math.cos(i) * i * 0.19
      box(p, cx, a.y + dy, size + 1, size, rim)
      box(p, cx, a.y + dy - 1, size, 1, core)
      if (i % 9 === 0 && !behind) {
        box(p, cx - 3, a.y - dy, 7, 1, core)
        box(p, cx, a.y - dy - 3, 1, 7, core)
      }
    }
  }
  p.save()
  p.translate(x, y)
  p.scale(-travel * scale, scale)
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
