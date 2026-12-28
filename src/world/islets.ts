import { frames } from '../art/atlas'
import { bank, dry } from './land'
import { sampleRoute } from './roads'
import type { Path, Point, World } from './model'
import type { Progress } from './progression'
import type { Terrain, Crossing } from './terrain'
import { clamp, grain, noise } from './random'

export interface Islet {
  at: Point
  landing: Point
  purpose: 'grove' | 'harbor' | 'cascade' | 'campus'
  radius: number
  bridge: Crossing
}

/** Choose a patch wide enough for both ends of a slanted crossbeam,
 * including the outer post, without running it into the river delta. */
function quay(land: Terrain, goal: number): Point {
  for (let i = 0; i <= 48; i++) {
    const x = goal + (i % 2 === 0 ? i / 2 : -(i + 1) / 2)
    const y = Math.min(...land.south.slice(x - 11, x + 12)) - (land.square ? 11 : 7)
    let clear = true
    for (let u = x - 11; u <= x + 11; u++) {
      if (!dry(land, u, y - 5, 2) || !dry(land, u, y + 5, 1)) {
        clear = false
        break
      }
    }
    if (clear) return [x, y]
  }
  return [goal, land.south[goal] - 8]
}

/** Leave a walking lane between each bridgehead and its building. */
export function outpostDoor({ at: [x, y], landing }: Islet): Point {
  return [x + Math.sign(x - landing[0]) * 8, y + 1]
}

interface SpringIsland {
  purpose: 'spring'
  at: Point
  radius: number
}
export type Shelf = Islet | SkyIsland | SpringIsland

/** Height of the grass at each x. The distant shelves taper more steeply
 * to leave open sky between their cliffs and the sails below. */
export function shelf(island: Shelf, seed: number, u: number) {
  const {
    at: [x, y],
    radius: r,
  } = island
  const d = r - Math.abs(u - x)
  const height = Math.max(
    Math.min(16, Math.ceil(d * 1.24)),
    Math.round(d * 0.41 + Math.min(1, d / 9) * (3 + 6 * noise(u / 13, 4, seed))),
  )
  const z = y + Math.round(4 * noise(u / 7, 0, seed) + 2 * noise(u / 3, 19, seed) - 3)
  if (island.purpose === 'spring') return { z, height: Math.min(height, Math.round(d * 0.31 + 1)) }
  if ('mast' in island) return { z, height: Math.min(height, Math.round(d * 0.49 + 3)) }
  return { z, height }
}

// Keep open air beneath the fall on both shallow and deep lakes. Its
// lip follows the island's turf, its last droplets stop halfway to shore.
export function skySpring(land: Terrain, seed: number) {
  if (!land.pool || land.kind !== 'lake' || land.young) return
  const [x, y] = land.peaks[0]
  const isle: SpringIsland = { purpose: 'spring', at: [x, y - 55], radius: 31 }
  const { z, height } = shelf(isle, seed, x)
  const lip = z + height
  let shore = y
  while (shore < land.pool.at[1] && bank(land, x, shore) > 0) shore++
  return { isle, lip, mist: Math.round((lip + shore) / 2) }
}

function approachBank(land: Terrain, west: boolean, small: boolean) {
  const chain = land.kind === 'islands' && !land.young
  const x = chain ? (west ? 155 : 405) : west ? 56 : 504
  const inv = (west ? 1 : -1) * (chain ? -1 : 1)
  // On the island chain, the western bridge lands beyond the wheat field.
  const goal = chain ? (west ? 42 : 489) : x + inv * (small ? 76 : 89)
  const bank = quay(land, goal)
  return { chain, x, inv, bank }
}

// Protect the future bridgeheads during the survey. A bigger harbor
// shouldn't evict an established house when the next island appears.
export function futureLandings(land: Terrain) {
  const banks = [true, false].map((west) => approachBank(land, west, false).bank)
  if (!land.crossings.length) banks.push(approachBank(land, land.seat[0] > 280, true).bank)
  return banks
}

/** Additional shelves in the foreground have their own vertical profiles.
 * Place the harbor opposite the highest point, then extend the other bank. */
export function islets(land: Terrain, progress: Progress, region: number): Islet[] {
  const { earned } = progress
  if (!earned.harbor && (!earned.bridge || land.crossings.length)) return []
  const left = land.seat[0] > 280
  function attach(west: boolean, purpose: Islet['purpose']): Islet {
    const small = purpose === 'grove'
    const { chain, x, inv, bank } = approachBank(land, west, small)
    const radius = small ? 32 : 49
    const y = chain ? 247 : small ? 234 : 245
    const at: Point = [x, y + Math.round(3 * grain(x, y, region))]
    const edge: Point = [x + inv * Math.round(radius * (small ? 0.43 : 0.52)), at[1] - 2]
    const bridge: Crossing = {
      from: inv === 1 ? edge : bank,
      to: inv === 1 ? bank : edge,
      style: chain || small ? 'rope' : 'arch',
      surface: earned.stone ? 'stone' : earned.bridge ? 'timber' : 'rock',
    }
    return {
      landing: bank,
      at,
      radius,
      purpose,
      bridge,
    }
  }
  const out = [attach(left, earned.harbor ? 'harbor' : 'grove')]
  if (earned.airship || earned.library)
    out.push(attach(!left, earned.library ? 'campus' : 'cascade'))
  return out
}

/** Find the nearest dry route and test each pixel on the walk to it. */
export function approaches(land: Terrain, roads: Path[]) {
  const spurs: Path[] = []
  for (const start of land.landings ?? []) {
    const candidates: Point[] = []
    for (const path of roads)
      if (!path.crossing) sampleRoute(path, (x, y) => candidates.push([x, y]))
    const distance = ([x, y]: Point) => (x - start[0]) ** 2 + (y - start[1]) ** 2
    candidates.sort((a, b) => distance(a) - distance(b))
    for (const end of candidates) {
      if (distance(end) < 4) continue
      const spur: Path = { points: [start, end], width: 4 }
      let clear = true
      sampleRoute(spur, (u, v) => {
        if (!dry(land, u, v, 1)) clear = false
      })
      if (clear) {
        spurs.push(spur)
        break
      }
    }
  }
  return spurs
}

export interface Mooring {
  at: Point
  width: number
  height: number
  sway: number
  lift: number
}

export interface SkyIsland extends Pick<Islet, 'at' | 'radius' | 'landing'> {
  purpose: 'beacon' | 'skyport'
  mast: Point
}

/** The beacon always rises on the castle side, leaving the opposite
 * airspace to the trading post. Both cables run into the back bank. */
export function skyIslands({ land, wonders }: Pick<World, 'land' | 'wonders'>): SkyIsland[] {
  const islands: SkyIsland[] = []
  const westCastle = land.seat[0] < 280
  for (const purpose of ['beacon', 'skyport'] as const) {
    if (!wonders.some((w) => w.id === purpose)) continue
    const west = purpose === 'beacon' ? westCastle : !westCastle
    const [x, y] = west ? [34, 57] : [519, 65]
    const bank = west ? 110 : 449
    islands.push({
      purpose,
      at: [x, y],
      radius: west ? 29 : 34,
      mast: [x + (west ? 21 : -24), y - 20],
      landing: [bank, land.north[bank] + 4],
    })
  }
  return islands
}

/** Reserve the swept area of the balloon and the dragon's whole orbit,
 * including tail sparks. If the skyline is full, fly farther up the valley. */
export function mooring({
  props,
  land,
  region,
  progress,
  wonders,
}: Pick<World, 'props' | 'land' | 'region' | 'progress' | 'wonders'>): Mooring {
  const islands = skyIslands({ land, wonders })
  const port = islands.find((i) => i.purpose === 'skyport')
  if (port) {
    const [x, y] = port.at
    return { at: [x, y - 22], width: 36, height: 31, sway: 5, lift: 2 }
  }
  let best = -Infinity
  let anchor: Mooring | undefined
  for (const [width, height, sway, lift] of [
    [54, 47, 13, 4],
    [54, 47, 6, 3],
    [36, 31, 8, 3],
    [28, 24, 5, 2],
  ]) {
    const reach = width / 2 + sway
    const sky = height + lift + 4
    for (let x = reach + 4; x <= 556 - reach; x += 5) {
      const gap = Math.abs(x - land.seat[0])
      if (islands.some((i) => Math.abs(i.at[0] - x) < i.radius + reach + 5)) continue
      if (progress.earned.dragon && gap < 135 + reach) continue
      let ceiling = 100
      for (const {
        kind,
        at: [u, v],
      } of props) {
        const [, , w, h] = frames[kind]
        const broad = kind === 'peak' && (land.kind === 'lake' || land.kind === 'mountain')
        const half = broad ? 43 : kind === 'mill' ? 32 : w / 2
        const rise = broad ? 74 : kind === 'mill' ? 70 : h
        if (Math.abs(u - x) < half + reach + 3) ceiling = Math.min(ceiling, v - rise)
      }
      const clearance = ceiling - sky - lift
      const score = Math.min(clearance, 24) + Math.min(1, gap / 185) * 12 + grain(x, 2, region) * 6
      if (score > best) {
        best = score
        anchor = { at: [x, clamp(ceiling - 17, sky, sky + 16)], width, height, sway, lift }
      }
    }
    if (best >= 23) break
  }
  return anchor!
}
