import { dry } from '../world/land'
import { type World, type Point, WIDTH } from '../world/model'
import { grain, noise } from '../world/random'
import { ramps } from './footing'
import { box, type Pen } from './pixels'
import type { Plot, Support } from './plots'
import { rail } from './timber'

/** Wear through the turf around the hearth, leaving a few tufts
 * between the outside stones. In Neon the hearth sits in a steel collar. */
export function clearing(p: Pen, world: World, [x, y]: Point) {
  const { theme, land, region } = world
  const { earth, stone } = ramps[theme]
  for (let i = -21; i <= 21; i++) {
    for (let j = -10; j <= 10; j++) {
      const u = x + i,
        v = y + j
      const d = Math.hypot(i, 2 * j)
      if (!dry(land, u, v, 1)) continue
      if (theme === 'neon') {
        const edge = Math.max(Math.abs(i), 2 * Math.abs(j), 0.68 * (Math.abs(i) + 2 * Math.abs(j)))
        if (edge > 16) continue
        const lamp = Math.abs(j) === 7 && Math.abs(i) < 4
        box(p, u, v, 1, 1, lamp ? '#6ce8ed' : stone[edge > 15 ? 0 : edge > 13 ? 4 : 2])
      } else {
        const fleck = grain(u, v, region)
        const edge = d + noise(u / 6, v / 3, region) * 4 + fleck * 2
        if (edge > 21) continue
        const tone = edge > 20 ? 1 : edge > 18 ? 2 : fleck > 0.66 ? 4 : 3
        box(p, u, v, 1, 1, earth[tone])
      }
    }
  }
}

/** Short returns fence one side of a cottage garden. Leave the end open
 * where it reaches a footpath, sheep pasture, field or bank. */
export function garden(p: Pen, world: World, lot: Plot, grid: Float32Array, open: Support) {
  const { prop, base, level, rise, door, first, last } = lot
  if (base !== 'house' && prop.kind !== 'barn') return
  const { theme, flock, land } = world
  const railColors =
    theme === 'meadow'
      ? undefined
      : theme === 'sakura'
        ? ['#64333a', '#8d3c2e', '#b34e31', '#da7442', '#ffd795']
        : ['#14112d', '#35335a', '#515787', '#6c73bc', '#5ddfe6']
  const preference = door - first < last - door ? 1 : -1
  for (const side of [preference, -preference]) {
    const x = (side > 0 ? last : first) + 3 * side
    const y = level(x) + rise + 2
    let width = 0
    for (let j = 0; j <= 18; j++) {
      const u = x + j * side,
        v = y + Math.floor(j / 2)
      if (!open(u, v) || !dry(land, u, v, 4) || grid[v * WIDTH + u] < 3) break
      if (flock.some(([a, b]) => Math.abs(a - u) + 2 * Math.abs(b - v) < 12)) break
      if (land.fire && Math.hypot(land.fire[0] - u, 2 * (land.fire[1] - v)) < 23) break
      if (j % 2 === 0) width = j
    }
    if (width < 10) continue
    const end = x + side * width
    for (let j = 0; j <= width; j++) {
      const u = x + j * side,
        v = y + Math.floor(j / 2)
      box(p, u, v, 1, 2, theme === 'neon' ? '#130f32' : '#41503980')
      if (theme !== 'neon' && grain(x, j, world.region) < 0.5) box(p, u, v, 1, 1, '#629137')
    }
    rail(p, [x, y], [end, y + width / 2], railColors)
    return
  }
}
