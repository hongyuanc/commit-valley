import { frames, type Sprite } from '../art/atlas'
import { dry, reserved } from './land'
import { WIDTH, type Field, type Land, type Neighbor, type Point, type Prop } from './model'
import { sampleRoute } from './roads'
import { grain } from './random'

// These are the smaller buildings that share a yard with a dated landmark.
// A narrow bank can do without a second roof. Never spill it over a bridge
// or across the river just to reach a population target.
export function neighbors(
  land: Land,
  region: number,
  props: Prop[],
  fields: Field[],
  roads: Float32Array,
) {
  const result: Neighbor[] = []
  const skyline: { at: Point; width: number; height: number }[] = props.map(({ at, kind }) => {
    const [, , width, height] = frames[kind]
    return { at, width: kind === 'mill' ? 60 : width, height }
  })
  function fits(x: number, y: number, height: number) {
    if (reserved(land, x, y, 10)) return false
    for (const {
      at: [u, v],
      width,
      height: h,
    } of skyline) {
      const dx = Math.abs(x - u)
      if (dx < 9 + width / 2 && y >= v - h && y - height <= v + 1) return false
    }
    for (const {
      at: [u, v],
      size,
    } of fields) {
      if (Math.abs(x - u) + 2 * Math.max(0, v - y - 3, y - height - v) < 2 * size + 13) return false
    }
    for (let i = -10; i <= 10; i++) {
      const foot = y - Math.floor(Math.abs(i) / 2)
      for (let j = foot - 3; j <= foot + 2; j++) {
        if (!dry(land, x + i, j, 3) || roads[j * WIDTH + x + i] < 1) return false
      }
    }
    return true
  }
  function place(kind: Neighbor['kind'], origin: Point, reach: number) {
    const [cx, cy] = origin
    const height = kind === 'house' ? 28 : kind === 'stall' ? 22 : 16
    let best: Point | undefined
    let cost = Infinity
    for (let dx = -reach; dx <= reach; dx += 3) {
      for (let dy = -32; dy <= 42; dy += 2) {
        const x = cx + dx,
          y = cy + dy
        const distance = Math.hypot(dx, dy * 1.75)
        if (distance > reach || distance < 21) continue
        // Prefer a doorstep on a lane and stagger adjacent gables.
        const foot = y * WIDTH + x
        const road = Math.min(
          roads[foot + 4 * WIDTH],
          roads[foot + 8 * WIDTH],
          roads[foot + 12 * WIDTH],
        )
        const score =
          distance +
          (road < 1 ? 0 : 13) +
          Math.abs(Math.abs(dx) * 0.5 - Math.abs(dy)) * 0.35 +
          grain(x, y, region) * 8
        if (score >= cost || !fits(x, y, height)) continue
        const at: Point = [x, y]
        let connected = true
        sampleRoute({ points: [origin, at], width: 2 }, (u, v) => {
          if (!dry(land, u, v, 1)) connected = false
        })
        if (!connected) continue
        best = at
        cost = score
      }
    }
    if (!best) return
    skyline.push({ at: best, width: 24, height })
    result.push({ kind, at: best, origin })
    return best
  }
  function site(kind: Sprite) {
    return props.find((s) => s.kind === kind)?.at
  }
  function lane(at?: Point) {
    if (!at) return
    const first = place('house', at, 87)
    if (first) place('house', first, 52)
  }
  const market = site('market')
  if (market && !land.square) place('stall', market, 42)
  const mill = site('mill')
  if (mill) place('hay', mill, 51)
  const smith = site('forge') ?? site('smithy')
  if (smith) place('timber', smith, 53)
  lane(site('cottage'))
  lane(site('hall'))
  lane(site('tower'))
  if (result.filter((s) => s.kind === 'house').length < 3) {
    lane(site('cabin'))
    lane(smith)
  }
  return result
}
