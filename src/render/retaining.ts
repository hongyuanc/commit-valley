import { span } from '../world/bridges'
import { bank } from '../world/land'
import { WIDTH, type World } from '../world/model'
import { grain } from '../world/random'
import { box, type Pen } from './pixels'
import type { Plot } from './plots'
import { ramps } from './footing'

/** The front bank bears the load when a wall or the underside of a
 * bridge comes close to the rim. Adjacent loads share a retaining wall. */
export function retainingDepth(world: World, plots: Plot[]) {
  const { land } = world
  const load = new Uint8Array(WIDTH)
  // Trading towns already have a full-height fortified promenade.
  if (land.square) return load
  function support(x: number, y: number, height: number) {
    const gap = land.south[x] - y
    if (gap >= -2 && gap < height) load[x] = Math.max(load[x], height - Math.max(0, gap))
  }
  for (const lot of plots) {
    if (!lot.rise) continue
    for (let x = lot.first; x <= lot.last; x++) support(x, lot.level(x) + lot.rise, 16)
  }
  for (const bridge of [...land.crossings, ...world.outposts.map((isle) => isle.bridge)]) {
    if (bridge.surface === 'rock') continue
    const { column, left, right } = span(bridge)
    for (let x = left; x <= right; x++) support(x, column(x).bottom, 17)
  }
  // Taper the return into the hillside at either end. Keep the bank
  // intact below the masonry and stop before the waterfall.
  for (let x = 1; x < WIDTH; x++) load[x] = Math.max(load[x], load[x - 1] - 1)
  for (let x = WIDTH - 2; x >= 0; x--) load[x] = Math.max(load[x], load[x + 1] - 1)
  for (let x = 0; x < WIDTH; x++) {
    const z = land.south[x]
    load[x] =
      load[x] < 4 || !land.depth[x] || bank(land, x, z) < 4
        ? 0
        : Math.max(0, Math.min(land.depth[x] - 4, load[x] - 1, 12))
  }
  return load
}

export function retain(p: Pen, world: World, plots: Plot[]) {
  const {
    land: { south },
    theme,
    region,
    mirrored,
  } = world
  const wall = retainingDepth(world, plots)
  const { stone } = ramps[theme]
  const neon = theme === 'neon'
  const sun = mirrored ? -1 : 1
  for (let x = 2; x < WIDTH - 2; x++) {
    const h = wall[x]
    if (!h) continue
    const b = south[x]
    const lit = south[x + sun] > south[x - sun] ? 1 : 0
    const brace = (x + (region % 13)) % 13
    const cap = Math.min(b, Math.round((south[x - 1] + b + south[x + 1]) / 3))
    const y = Math.max(b - 2, cap)
    box(p, x, b + h - 1, 1, 3, stone[0] + '8c')
    for (let j = 0; j < b + h - y; j++) {
      const row = Math.floor(j / 3)
      const u = x + 4 * row
      const hue = grain(Math.floor(u / 8), row, region) > 0.62 ? 1 : 0
      const seam = j % 3 === 2 || u % 8 === 0
      const tone = neon ? (brace < 2 ? 1 : brace === 2 ? 3 : 2) : seam ? 1 + lit : 2 + lit + hue
      box(p, x, y + j, 1, 1, stone[tone])
    }
    if (brace < 3 && h >= 6) {
      box(p, x, y, 1, h + 1, stone[brace === 0 ? 4 : brace === 1 ? 3 : 1])
    }
    box(p, x, y, 1, 1, stone[x % 8 === 0 ? 3 : 5])
    if (neon) {
      if (brace > 3 && brace < 10 && h > 6)
        box(p, x, y + 3, 1, 1, brace < 7 ? '#36daf3' : '#272444')
    } else if (grain(Math.floor(x / 3), b >> 3, region) < 0.34) {
      box(p, x, y, 1, x % 4 === 0 ? 3 : 1, '#528342')
      box(p, x, y - 1, 1, 1, '#a1c84d')
    }
  }
}
