import { frames } from '../art/atlas'
import { dry } from './land'
import { sampleRoute } from './roads'
import type { Path, Point, World } from './model'
import type { Progress } from './progression'
import type { Terrain, Crossing } from './terrain'
import { clamp, grain } from './random'

export interface Islet {
  at: Point
  landing: Point
  purpose: 'grove' | 'harbor' | 'cascade'
  radius: number
  bridge: Crossing
}

/** Additional shelves in the foreground have their own vertical profiles.
 * Place the harbor opposite the highest point, then extend the other bank. */
export function islets(land: Terrain, progress: Progress, region: number): Islet[] {
  const { earned } = progress
  if (!earned.harbor && (!earned.bridge || land.crossings.length)) return []
  const left = land.seat[0] > 280
  function attach(west: boolean, purpose: Islet['purpose']): Islet {
    const chain = land.kind === 'islands' && !land.young
    const small = purpose === 'grove'
    const radius = small ? 32 : 49
    const x = chain ? (west ? 155 : 405) : west ? 56 : 504
    const y = chain ? 247 : small ? 234 : 245
    const inv = (west ? 1 : -1) * (chain ? -1 : 1)
    const u = x + inv * (chain ? 84 : small ? 76 : 89)
    const bank: Point = [u, land.south[u] - (land.square ? 11 : 6)]
    const edge: Point = [x + inv * Math.round(radius * 0.52), y - 6]
    const bridge: Crossing = {
      from: inv === 1 ? edge : bank,
      to: inv === 1 ? bank : edge,
      style: chain || small ? 'rope' : 'arch',
      surface: earned.stone ? 'stone' : earned.bridge ? 'timber' : 'rock',
    }
    return {
      landing: bank,
      at: [x, y + Math.round(3 * grain(x, y, region))],
      radius,
      purpose,
      bridge,
    }
  }
  const out = [attach(left, earned.harbor ? 'harbor' : 'grove')]
  if (earned.airship) out.push(attach(!left, 'cascade'))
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
      if (distance(end) < 4) break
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

/** Find a clear patch of sky for the airship, accounting for the full
 * width of mill sails and for the flight of a streak dragon. */
export function mooring({ props, land, region }: Pick<World, 'props' | 'land' | 'region'>): Point {
  let best = 0,
    anchor: Point = [66, 59]
  for (let x = 50; x < 514; x += 9) {
    let ceiling = 100
    for (const {
      kind,
      at: [u, v],
    } of props) {
      const [, , w, h] = frames[kind]
      if (Math.abs(u - x) < (kind === 'mill' ? 32 : w / 2) + 44) ceiling = Math.min(ceiling, v - h)
    }
    const distance = Math.min(1, Math.abs(x - land.seat[0]) / 185)
    const score = ceiling + distance * 27 + grain(x, 2, region) * 12
    if (score > best) {
      best = score
      anchor = [x, clamp(ceiling - 21, 57, 71)]
    }
  }
  return anchor
}
