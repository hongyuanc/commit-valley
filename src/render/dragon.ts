import { flyby, flightFrames } from './flyby'
import { FPS } from './ambient'
import type { Orbit } from '../world/discovery'
import type { Mooring } from '../world/islets'
import type { Theme } from '../world/themes'
import { dragonPose, dragonColors, flightCycle } from '../art/dragons'
import { box, surface, type Pen } from './pixels'

const poses = new Map<string, HTMLCanvasElement>()
// Keep the repeating size classes. Intermediate flyby sizes are drawn
// only once or twice per replay and need no permanent canvas.
export function dragonSprite(theme: Theme, scale: number, frame: number) {
  const beat = frame % flightCycle[theme]
  const key = theme + scale + ':' + beat
  const cached = poses.get(key)
  if (cached) return cached
  const { width, height, pixels } = dragonPose(theme, scale, beat)
  const p = surface(width, height)
  for (let i = 0; i < pixels.length;) {
    const color = pixels[i]
    let next = i + 1
    while (next % width && pixels[next] === color) next++
    if (color) box(p, i % width, Math.floor(i / width), next - i, 1, dragonColors[theme][color])
    i = next
  }
  if (Number.isInteger(scale)) poses.set(key, p.canvas)
  return p.canvas
}

/** Two depth passes for one orbit. Keep the silhouette on its native
 * grid. Only the direction of travel is mirrored on the return pass. */
export function dragon(
  p: Pen,
  orbit: Orbit,
  t: number,
  behind: boolean,
  theme: Theme,
  age = 0,
  dock?: Mooring | null,
) {
  const flight = flyby(orbit, t, age, dock)
  const { x, y, behind: far } = flight
  if (far !== behind) return
  const travel = far ? 1 : -1
  const scale = 'halfWidth' in flight ? flight.halfWidth / 17 : flight.scale
  if (age > 0 && age < flightFrames) {
    const [rim, core] =
      theme === 'neon'
        ? ['#fa68de', '#99ffff']
        : theme === 'sakura'
          ? ['#f85c96', '#fff7cc']
          : ['#ff8a27', '#fffba5']
    // Sample past positions, not past renders. Scrubbing and GIF palette
    // sampling can request these frames in any order.
    for (let i = 1; i <= 36; i++) {
      const lag = i / 6
      if (lag > age || lag > flightFrames - age) break
      const a = flyby(orbit, t - lag / FPS, age - lag, dock)
      if (a.behind !== behind) break
      const size = behind || i > 15 ? 1 : 2
      const dy = Math.sin(i * 0.49 + age) * i * 0.47
      const cx = a.x + travel * Math.cos(i) * i * 0.19
      box(p, cx, a.y + dy, size + 1, size, rim)
      box(p, cx, a.y + dy - 1, size, 1, core)
      if (i % 9 === 0 && !behind) {
        box(p, cx - 3, a.y - dy, 7, 1, core)
        box(p, cx, a.y - dy - 3, 1, 7, core)
      }
    }
  }
  if (orbit.scale === 2 && (age <= 0 || age >= flightFrames)) {
    // Little bursts of starlight follow the tail through the turn.
    for (let i = 0; i < 6; i++) {
      const f = (t + i * 0.37) % 1
      const u = x - travel * (36 + f * 14)
      const v = y + Math.sin(i * 7 + t * Math.PI) * 9 + f * 8
      const light = theme === 'neon' ? '#8dffff' : '#fff6b0'
      if (i % 3 === 0 && f < 0.55) {
        box(p, u - 2, v, 5, 1, light)
        box(p, u, v - 2, 1, 5, light)
      }
      box(p, u, v, 1, 1, f < 0.5 ? '#ffffff' : light)
    }
  }
  p.save()
  p.translate(x, y)
  p.scale(-travel, 1)
  const sprite = dragonSprite(theme, scale, Math.floor(t * FPS))
  p.drawImage(sprite, -sprite.width / 2, -Math.round(19 * scale))
  for (let i = 0; i < 3; i++) {
    const f = (t * 2 + i / 3) % 1
    const a = 17 * scale + 2 + 12 * f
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
