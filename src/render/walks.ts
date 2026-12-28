import { dry } from '../world/land'
import { type Point, type World, WIDTH, HEIGHT } from '../world/model'
import { pave, roads } from '../world/roads'
import type { Plot, Support } from './plots'

/** Keep the door walks out of garden beds, other buildings and tree
 * trunks. This is a screen-space mask, never part of the simulation. */
export function clearance(world: World, plots: Plot[]): Support {
  const occupied = new Uint8Array(WIDTH * HEIGHT)
  function reserve([x, y]: Point, radius: number) {
    for (let j = -Math.floor(radius / 2); j <= Math.floor(radius / 2); j++) {
      const spread = radius - 2 * Math.abs(j)
      const mid = (y + j) * WIDTH + x
      occupied.fill(1, mid - spread, mid + spread + 1)
    }
  }
  for (const field of world.fields) reserve(field.at, field.size * 2 + 2)
  for (const {
    at: [x, y],
  } of world.neighbors)
    reserve([x, y - 4], 12)
  const walls = new Set(plots.map((lot) => lot.prop))
  for (const prop of world.props) if (!walls.has(prop)) reserve(prop.at, 5)
  for (const { first, last, level, rise } of plots) {
    for (let x = first; x <= last; x++) {
      const floor = level(x)
      for (let y = floor - 9; y <= floor + rise; y++) occupied[y * WIDTH + x] = 1
    }
  }
  return (x, y) => !occupied[y * WIDTH + x] && dry(world.land, x, y, 1)
}

// Each step is two pixels wide in this projection. Search in rings,
// favoring the front of the building when two walks are equally short.
const moves: Point[] = [
  [0, 1],
  [-2, 1],
  [2, 1],
  [-2, 0],
  [2, 0],
  [-2, -1],
  [2, -1],
  [0, -1],
  [-1, 0],
  [1, 0],
]

/** Only the last few steps depend on where this façade has a door.
 * Go around a corner if the street passes behind the house. */
export function approach(world: World, lot: Plot, grid: Float32Array, open: Support): Point[] {
  const { land } = world
  if (lot.base === 'roots' || lot.base === 'square' || lot.prop.kind === 'wagon') return []
  if (lot.prop === world.sites[0] && !land.young && land.kind === 'mountain') return []
  if (open(...lot.landing)) {
    const walk = joinStreet([lot.landing], grid, open)
    if (walk.length) return walk
  }
  // At a sharp river bend the front step can open onto a narrow ledge.
  // Join the street to the walkable side of the same apron in that case.
  const verge: Point[] = []
  for (let x = lot.first; x <= lot.last; x++) {
    const y = lot.level(x) + lot.rise + 1
    if (open(x, y)) verge.push([x, y])
  }
  for (const x of [lot.first - 2, lot.last + 2]) {
    for (let y = lot.level(x) - 3; y <= lot.level(x) + lot.rise; y++)
      if (open(x, y)) verge.push([x, y])
  }
  return joinStreet(verge, grid, open)
}

function joinStreet(queue: Point[], grid: Float32Array, open: Support): Point[] {
  const parent = queue.map(() => -1)
  const visited = new Set(queue.map(([x, y]) => y * WIDTH + x))
  let next = 0
  for (let radius = 0; radius <= 40 && next < queue.length; radius++) {
    const end = queue.length
    for (; next < end; next++) {
      const [x, y] = queue[next]
      if (grid[y * WIDTH + x] <= -0.5) {
        const path: Point[] = []
        for (let j = next; j >= 0; j = parent[j]) path.push(queue[j])
        return path.reverse()
      }
      for (const [dx, dy] of moves) {
        const u = x + dx,
          v = y + dy,
          key = v * WIDTH + u
        if (visited.has(key) || !open(u, v)) continue
        if (Math.abs(dx) === 2 && (!open(x + dx / 2, y) || !open(x + dx / 2, v))) continue
        visited.add(key)
        parent.push(next)
        queue.push([u, v])
      }
    }
  }
  return []
}

export function streets(world: World, plots: Plot[]) {
  const grid = roads(world)
  const clear = clearance(world, plots)
  // Evaluate every walk against the same streets before stamping any
  // of them. A change in the paint order can't reroute a neighbor.
  const walks = plots.map((lot) => approach(world, lot, grid, clear))
  for (const [i, points] of walks.entries()) {
    if (points.length > 1) pave(grid, { points, width: plots[i].rise >= 4 ? 4 : 3 }, clear)
  }
  for (const {
    at: [x, y],
    kind,
  } of world.neighbors) {
    if (kind !== 'house') continue
    const door: Point = [x + (world.mirrored ? 5 : -5), y + 1]
    const step: Point = clear(...door) ? door : [x, y + 3]
    if (!clear(...step)) continue
    const points = joinStreet([step], grid, clear)
    if (points.length > 1) pave(grid, { points, width: 2 }, clear)
  }
  const fire = world.land.fire
  if (fire) {
    const [x, y] = fire
    const points: Point[] = [plots[0].landing, [x - 19, y - 10], [x - 7, y - 6], fire]
    pave(grid, { points, width: 4 }, clear)
  }
  return { grid, clear }
}
