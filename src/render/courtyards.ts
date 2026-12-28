import { dry, reserved } from '../world/land'
import { WIDTH, type Point, type World } from '../world/model'
import { grain, noise } from '../world/random'
import { ramps } from './footing'
import { box, type Pen } from './pixels'
import { rail } from './timber'
import type { Support } from './plots'

type Surface = 'plaza' | 'garden' | 'work' | 'farm' | 'pasture'

// A common floor between neighbors. In ground coordinates a rectangle
// has four 2:1 edges. Truncate its empty corners along long streets.
export function courtyards(p: Pen, world: World, grid: Float32Array, clear: Support) {
  const { land, sites, region, theme, neighbors } = world
  if (land.fire) return
  const { stone, earth } = ramps[theme]
  const metal = theme === 'neon'
  const xAxis = ([x, y]: Point) => x + 2 * y
  const yAxis = ([x, y]: Point) => x - 2 * y
  function floor(points: Point[], type: Surface, margin: number) {
    const a = points.map(xAxis),
      b = points.map(yAxis)
    const u0 = Math.min(...a) - margin,
      u1 = Math.max(...a) + margin
    const v0 = Math.min(...b) - margin,
      v1 = Math.max(...b) + margin
    const left = Math.min(...points.map(([x]) => x)) - margin
    const right = Math.max(...points.map(([x]) => x)) + margin
    const top = Math.min(...points.map(([, y]) => y)) - margin / 2
    const front = Math.max(...points.map(([, y]) => y)) + margin / 2
    const paved = type === 'plaza' || metal
    if (type !== 'pasture')
      for (let x = left; x <= right; x++) {
        for (let y = top; y <= front; y++) {
          const u = x + 2 * y,
            v = x - 2 * y
          const edge = Math.min(
            u - u0,
            u1 - u,
            v - v0,
            v1 - v,
            x - left,
            right - x,
            2 * (front - y),
            2 * (y - top),
          )
          if (edge < 0 || !dry(land, x, y, 3) || reserved(land, x, y)) continue
          const road = grid[WIDTH * y + x]
          if (road < 0 && type !== 'plaza') continue
          const fleck = grain(x, y, region)
          if (paved) {
            const seam = u % 8 === 0 || v % 8 === 0
            const tint = grain(Math.floor(u / 8), Math.floor(v / 8), region)
            let tone = seam ? 3 : tint > 0.7 ? 4 : 5
            if (edge < 5 && road > 0) tone = edge < 1 || edge === 4 ? 2 : seam ? 4 : 6
            box(p, x, y, 1, 1, stone[metal ? Math.max(0, tone - 2) : tone])
          } else {
            const wear = edge - noise(x / 7, y / 4, region) * 4 - fleck * 2
            if (wear < 0) continue
            const tone = wear < 1.5 ? 1 : wear < 3 ? 2 : fleck > 0.72 ? 4 : 3
            box(p, x, y, 1, 1, type === 'work' ? stone[tone + 1] : earth[tone])
          }
        }
      }
    // Edge the two forward faces with low, broken runs of hedge or
    // coping. Leave gates wherever a footpath, crop or pasture meets it.
    for (const side of [-1, 1]) {
      const end = Math.floor((u1 + v0) / 2)
      const lip = (x: number) => Math.floor((side < 0 ? x - v0 : u1 - x) / 2)
      const first = side < 0 ? left : end + 1
      const last = side < 0 ? end : right
      let start = first
      for (let x = first; x <= last + 1; x++) {
        const y = lip(x)
        if (
          x <= last &&
          y <= front &&
          y >= top &&
          clear(x, y) &&
          dry(land, x, y, 4) &&
          !reserved(land, x, y, 2) &&
          grid[y * WIDTH + x] > 3 &&
          !world.flock.some(([a, b]) => Math.abs(a - x) + 2 * Math.abs(b - y) < 12)
        )
          continue
        if (type === 'pasture' && x - start >= 12) {
          rail(p, [start + 1, lip(start + 1)], [x - 2, lip(x - 2)], metal ? stone : undefined)
        } else if (type !== 'pasture' && x - start >= 10)
          for (let i = start; i < x; i++) {
            const v = lip(i)
            const post = i === start || i === x - 1
            const seam = (i - start) % 6 === 0
            const sprig = grain(i, v, region)
            const high = type === 'garden' || type === 'farm'
            const h = post ? 6 : high ? 4 + Math.floor(sprig * 2) : 4
            box(p, i, v - h, 1, h + 1, stone[1])
            if (high && !post && !metal) {
              box(p, i, v - h, 1, h, '#345843')
              box(p, i, v - h, 1, h - 2, (side === -1) !== world.mirrored ? '#649740' : '#467e3c')
              box(
                p,
                i,
                v - h,
                1,
                1,
                sprig > 0.85 ? (theme === 'sakura' ? '#ff9aac' : '#fff291') : '#a2cd44',
              )
            } else {
              box(p, i, v - h, 1, h - 1, stone[seam ? 2 : 3])
              box(p, i, v - h, 1, 1, metal ? '#45e1e9' : stone[seam ? 4 : 6])
            }
          }
        start = x + 1
      }
    }
  }
  const first = world.flock[0]
  if (first) {
    const group = world.flock.filter(([x, y]) => Math.hypot(x - first[0], (y - first[1]) * 2) < 75)
    if (group.length > 1) floor(group, 'pasture', 22)
  }
  for (const { at, origin, kind } of neighbors) {
    if (kind === 'stall') continue
    const together = Math.hypot(at[0] - origin[0], (at[1] - origin[1]) * 2) < 50
    const type = kind === 'house' ? 'garden' : kind === 'hay' ? 'farm' : 'work'
    floor(together ? [at, origin] : [at], type, type === 'garden' ? 18 : 20)
  }
  const mill = sites.find((s) => s.kind === 'mill')
  const wheat = world.fields.find((f) => f.crop === 'wheat')
  if (mill && wheat && Math.hypot(mill.at[0] - wheat.at[0], (mill.at[1] - wheat.at[1]) * 2) < 82)
    floor([mill.at, wheat.at], 'farm', 22)
  if (!land.square) {
    const points = sites
      .filter((s) => s.kind === 'market' || s.kind === 'fountain')
      .map((s) => s.at)
    const stall = neighbors.find((s) => s.kind === 'stall')
    if (stall) points.push(stall.at)
    if (points.length) floor(points, 'plaza', 24)
  }
}
