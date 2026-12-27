import { regional } from './landmarks'
import { frames, type Sprite } from '../art/atlas'
import { WIDTH, type Path, type Point, type Prop } from './model'
import type { Terrain } from './terrain'
import { supported } from './foundations'
import { dry, reserved } from './land'
import { sampleRoute } from './roads'
import { grain, random } from './random'

interface Lot {
  x: number
  y: number
  road: Point
  distance: number
}

/** Survey dry ground along the actual street network. Each candidate has an
 * entrance and a nearest road, so its eventual doorstep can meet the lane. */
function survey(land: Terrain, paths: Path[], seed: number) {
  const rng = random(seed + 31)
  const samples: Point[] = []
  for (const path of paths) {
    if (path.crossing) continue
    let tick = 0
    sampleRoute(path, (x, y) => {
      if (tick++ % 5 === 0) samples.push([x, y])
    })
  }
  const lots: Lot[] = []
  for (let i = 23; i < WIDTH - 18; i += 5) {
    for (let j = 74; j < land.south[i] + 3; j += 4) {
      const x = i + rng.int(-2, 2),
        y = j + rng.int(-1, 1)
      if (!dry(land, x, y, 5) || reserved(land, x, y, 5)) continue
      let d2 = 60 ** 2,
        road: Point | undefined
      for (const sample of samples) {
        const dx = x - sample[0],
          dy = y - sample[1]
        const d = dx * dx + dy * dy * 2.4
        if (d < d2) {
          d2 = d
          road = sample
        }
      }
      if (road && d2 >= 60) lots.push({ x, y, road, distance: Math.sqrt(d2) })
    }
  }
  return lots
}

function silhouette(kind: Sprite) {
  const [, , w, h] = frames[kind]
  // The sails extend past the mill sprite.
  return kind === 'mill' ? [62, 62] : [w, h]
}

const natural = new Set<Sprite>(['blossom', 'oak', 'ancient', 'spruce', 'apple'])

/** Favor an open view of the door, roads between houses, and broad
 * horizontal separation for tall buildings. */
export function parcels(land: Terrain, paths: Path[], seed: number, fixed: Prop[]) {
  const lots = survey(land, paths, seed)
  const skyline = fixed.map(({ kind, at: [x, y] }) => {
    const [w, h] = silhouette(kind)
    return { x, y, w, h }
  })
  const spurs: Path[] = []
  function place(kind: Sprite, rank: number, vacant = false): Point {
    const [w, h] = silhouette(kind)
    const base = Math.round(w * 0.28)
    const tree = natural.has(kind)
    let best: Lot | undefined,
      score = Infinity
    for (const lot of lots) {
      const { x, y, distance, road } = lot
      if (y < h + 5 || x - w / 2 < 2 || x + w / 2 >= WIDTH - 2) continue
      if (!dry(land, x - base, y - 2, 1) || !dry(land, x + base, y - 2, 1)) continue
      let cost = grain(x, y, seed + rank * 11) * 25
      if (land.pool) {
        const {
          at: [px, py],
          rx,
        } = land.pool
        if (
          Math.abs(x - px) < rx + w * 0.4 &&
          y > py &&
          y - h < py + (land.kind === 'forest' ? 10 : 5)
        )
          cost += 500
      }
      if (land.square) {
        const [tx, ty] = land.square
        if (Math.abs(x - tx) < 78 + w / 2 && y > ty && y - h < ty + 16) cost += 410
        if (y > land.south[x] - 25) cost += 48
      }
      if (!land.young && land.kind === 'mountain') {
        const [hx, hy] = land.seat
        if (Math.abs(x - hx + 20) < w / 2 + 17 && y > hy && y - h < hy + 52) cost += 420
      }
      for (const { from, to } of land.crossings) {
        if (
          x + w / 2 > from[0] - 6 &&
          x - w / 2 < to[0] + 6 &&
          y > Math.min(from[1], to[1]) - 4 &&
          y - h < Math.max(from[1], to[1]) + 7
        )
          cost += 180
      }
      let nearest = 10000
      for (const other of skyline) {
        const dx = Math.abs(x - other.x),
          dy = y - other.y
        const distance = dx * dx + dy * dy * 1.9
        nearest = Math.min(nearest, distance)
        const hw = (w + other.w) / 2,
          hh = Math.min(y, other.y) - Math.max(y - h, other.y - other.h)
        const overlap = Math.min(w, other.w, hw - dx)
        if (overlap > 0 && hh > 0) {
          const cover = (overlap * hh) / Math.min(w * h, other.w * other.h)
          cost += cover * 175 + Math.max(0, cover - 0.21) * 2500
        }
        const center = dy - (h - other.h) / 2
        const gap = Math.max(dx, Math.abs(center))
        if (gap < 30) cost += (30 - gap) * 70
      }
      if (nearest < 32 * 32) cost += (32 - Math.sqrt(nearest)) * 75
      cost -= Math.min(78, Math.sqrt(nearest)) * 0.9
      cost += Math.abs(distance - (tree ? 23 : 13)) * (tree ? 0.45 : 1)
      if (!tree && road[1] < y) cost += 9
      // The former seat of the region should still have its own skyline
      // once a castle occupies the central hill.
      if (!land.young && kind === regional[land.kind])
        cost += Math.max(0, 132 - Math.abs(x - land.seat[0])) * 2.4
      if (h > 45) cost += Math.max(0, y - 151) * 0.78
      if (kind === 'mill') cost += Math.max(0, 125 - Math.abs(x - 280)) * 0.48
      if (kind === 'fountain' || kind === 'well') cost += Math.abs(x - 280) * 0.17
      if (kind === 'market' && land.square) cost += Math.abs(x - land.square[0]) * 0.45
      if (
        cost < score &&
        supported(land, kind, x, y) &&
        (kind !== 'forge' || supported(land, 'smithy', x, y))
      ) {
        score = cost
        best = lot
      }
    }
    if (!best) throw new Error('No dry land for ' + kind)
    const { x, y, road } = best
    skyline.push({ x, y, w, h })
    if (!vacant && !tree && best.distance > 8 && best.distance < 46) {
      const lane: Path = { width: 3, points: [[x, y], road] }
      let clear = true
      sampleRoute(lane, (u, v) => {
        if (!dry(land, u, v, 1)) clear = false
      })
      if (clear) spurs.push(lane)
    }
    return [x, y]
  }
  return { place, spurs }
}
