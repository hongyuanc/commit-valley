import type { Point, World } from '../world/model'
import { mix } from '../world/random'
import { LOOP } from './ambient'
import { box, oval, type Pen } from './pixels'

interface Walker {
  x: number
  y: number
  facing: number
  step: number
  outfit: number
}

/** Place feet by arc length so the stride doesn't speed up on short corners. */
function along(points: Point[], distance: number): Point {
  let d = distance
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1],
      [u, v] = points[i]
    const len = Math.hypot(u - x, v - y)
    if (d <= len && len > 0) return [mix(x, u, d / len), mix(y, v, d / len)]
    d -= len
  }
  return points.at(-1)!
}

export function travelers({ paths, land, stats }: World, t: number): Walker[] {
  const [bridge, level] = land.bridge
  const walkers: Walker[] = []
  function walk(points: Point[], offset: number, span: number, start: number, outfit: number) {
    const phase = (t / LOOP + start) % 1
    const progress = Math.min(1, Math.abs(phase * 2 - 1) * 1.08)
    const d = offset + span * progress
    const [x, y] = along(points, d)
    const dx = along(points, d + 1)[0] - along(points, d - 1)[0]
    const rel = (x - bridge) / 20
    const onBridge = Math.abs(rel) < 1 && Math.abs(y - level) < 6
    const h = onBridge ? 4 * (1 - rel * rel) : 0
    walkers.push({
      x: Math.round(x),
      y: Math.round(y - h),
      facing: (phase < 0.5 ? -1 : 1) * (dx < 0 ? -1 : 1),
      step: Math.floor(d / 1.5) % 4,
      outfit,
    })
  }
  const main = paths[0].points
  walk(main.slice(1), bridge - main[1][0] - 26, 54, 0.34, 0)
  if (stats.active >= 8) walk(main.slice(5), 20, 52, 0.18, 1)
  if (stats.active > 10) walk(paths[2].points, 12, 53, 0.88, 2)
  if (stats.active > 90) {
    walk(main.slice(10), 14, 48, 0.11, 3)
    walk(paths[4].points, 30, 48, 0.47, 0)
  }
  if (stats.active > 270) walk(paths[1].points, 2, 34, 0.84, 1)
  return walkers.sort((a, b) => a.y - b.y)
}

const coats = ['#d63b2a', '#3363b3', '#1b8456', '#9b4085']
const light = ['#ff9361', '#72c4f3', '#80cf63', '#ee82a6']
export function villager(p: Pen, { x, y, step, facing: d, outfit: i }: Walker) {
  const dark = '#482f3d'
  const mid = step % 2 === 1
  const y0 = y - (mid ? 1 : 0)
  oval(p, x + 1, y, 4, 1, '#24454161')
  box(p, x - 1, y - 3, 3, 3, dark)
  box(p, x - (mid ? 1 : 2), y - 1, 2, 2, dark)
  box(p, x + (mid ? 0 : 1), y - 1, 2, 2, dark)
  box(p, x - 2, y0 - 5, 5, 4, dark)
  box(p, x - 3 * d - 1, y0 - 5, 2, 4, '#753542')
  box(p, x - 3 * d - 1, y0 - 5, 2, 2, '#ce773a')
  box(p, x - 2, y0 - 5, 5, 3, coats[i])
  box(p, x - 1, y0 - 4, 2, 1, light[i])
  const arm = mid ? 0 : step === 0 ? 1 : -1
  box(p, x + arm - 1, y0 - 3, 2, 1, '#ffc180')
  box(p, x - 2, y0 - 10, 5, 6, dark)
  box(p, x - 3, y0 - 9, 7, 3, dark)
  box(p, x + (d === 1 ? 0 : -2), y0 - 7, 3, 3, '#ffc37c')
  box(p, x + d, y0 - 6, 1, 1, dark)
  if (i % 2 === 0) {
    box(p, x - 2, y0 - 11, 5, 4, dark)
    box(p, x - 1, y0 - 10, 3, 2, light[i])
    box(p, x - 2, y0 - 9, 5, 2, coats[i])
    box(p, x - 3, y0 - 8, 7, 1, light[i])
    box(p, x - 2 * d, y0 - 8, 1, 3, coats[i])
  } else {
    box(p, x - 2, y0 - 10, 5, 3, '#aa562d')
    box(p, x - 1, y0 - 10, 3, 1, '#f5a452')
    if (i === 3) box(p, x - 3, y0 - 8, 7, 1, '#ffe785')
  }
}
