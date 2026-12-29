import { deck } from './bridges'
import { frames, type Sprite } from '../art/atlas'
import { outpostDoor, mooring, type Mooring } from './islets'
import type { Point, World } from './model'
import type { Reward } from './progression'
import { clamp } from './random'

export type Highlight = Reward | 'scaffold'
export interface Place {
  at: Point
  width: number
  height: number
}

function sprite(kind: Sprite, at: Point) {
  const [, , width, height] = frames[kind]
  return { at, width, height }
}

export function airshipPosition({ at: [x, y], sway, lift }: Mooring, t: number): Point {
  const a = (t * Math.PI) / 6
  return [x + Math.round(Math.sin(a) * sway), y + Math.round(Math.cos(a * 2) * lift)]
}

// The original cover and the timed Evolution close-up use the same heading.
export const coverAngle = 0.42

/** Frame the cover in the widest gap between the peaks and the castle.
 * Only the lifts and the moving airship bound the full flight. The renderer
 * draws the outward leg in front of the skyline and the return behind it. */
export function dragonOrbit(world: World, dock: Mooring | null) {
  const { land, props, wonders } = world
  const barriers = [{ x: land.seat[0], half: 39 }]
  for (const prop of props) {
    if (prop.kind === 'peak')
      barriers.push({
        x: prop.at[0],
        half: land.kind === 'lake' ? 43 : land.kind === 'mountain' ? 32 : 24,
      })
  }
  const west = 88
  const east = 472
  const reach = dock ? dock.width / 2 + dock.sway + 6 : 0
  if (dock) barriers.push({ x: dock.at[0], half: reach })
  let left = west,
    width = 0,
    center = 0
  for (const { x, half } of [...barriers, { x: east, half: 0 }].sort((a, b) => a.x - b.x)) {
    const gap = Math.min(east, x - half) - left
    if (gap > width) {
      width = gap
      center = left + gap / 2
    }
    left = Math.max(left, x + half)
  }
  const scale = wonders.some((w) => w.id === 'elder') ? 2 : 1
  const margin = 18 * scale
  const opening = { center, radius: Math.min(108, Math.max(0, width / 2 - margin)) }
  const coverX = center + opening.radius * Math.cos(coverAngle)
  const from = dock && dock.at[0] < center ? Math.max(west, dock.at[0] + reach) : west
  const to = dock && dock.at[0] > center ? Math.min(east, dock.at[0] - reach) : east
  const radius = (to - from) / 2 - margin
  const middle = (from + to) / 2
  const start = Math.acos(clamp((coverX - middle) / radius, -1, 1))
  return { center: middle, radius, start, opening, scale }
}

export type Orbit = ReturnType<typeof dragonOrbit>

export function dragonFlight({ center, radius, scale, start }: Orbit, t: number, phase: number) {
  const turn = (t * Math.PI) / 6 + phase
  const angle = turn + start
  const depth = Math.sin(angle)
  const x = center + radius * Math.cos(angle)
  // Keep the still at its original height. Dip over the roofs on the near
  // leg and climb back to the high line before turning behind the ridge.
  const wave = Math.sin(turn + coverAngle)
  const dip = 18 * Math.max(0, depth) * Math.sin(turn) ** 2
  const height = (scale === 2 ? 44 + 4 * wave : 32 + 10 * wave) + dip
  return { x, height, depth, angle, bob: 2 * Math.sin(t * Math.PI * 3) }
}

export function dragonPosition(orbit: Orbit, t: number) {
  const { x, height, depth, bob } = dragonFlight(orbit, t, 0)
  return { x: Math.round(x), y: Math.round(height + bob), behind: depth < 0, scale: orbit.scale }
}

/** Where the achievement is visible right now. Earlier forms such as a
 * blacksmith upgraded to a forge stay in the book but lose their pin. */
export function place(world: World, id: Highlight, t = 0): Place | undefined {
  if (id !== 'scaffold' && !world.progress.earned[id]) return
  const prop = world.props.find((p) => (id === 'scaffold' ? p.kind === id : p.reward === id))
  if (prop) return sprite(prop.kind, prop.at)
  if (id === 'garden' || id === 'wheat') {
    const field = world.fields.find((f) => f.crop === (id === 'garden' ? 'greens' : 'wheat'))
    if (!field) return
    const {
      at: [x, y],
      size,
    } = field
    return { at: [x, y + size], width: 4 * size, height: 2 * size }
  }
  if (id === 'bridge' || id === 'stone') {
    const crossing = world.land.crossings[0] ?? world.outposts[0]?.bridge
    if (!crossing || crossing.surface !== (id === 'bridge' ? 'timber' : 'stone')) return
    return {
      at: deck(crossing, 0.5),
      width: Math.abs(crossing.to[0] - crossing.from[0]) * 0.78,
      height: 15,
    }
  }
  if (id === 'sheep' && world.flock.length) return { at: world.flock[0], width: 14, height: 10 }
  if (id === 'harbor' || id === 'library') {
    const dock = world.outposts.find((o) => o.purpose === (id === 'library' ? 'campus' : 'harbor'))
    if (dock) return sprite(id, outpostDoor(dock))
  }
  if (id === 'airship') {
    const dock = mooring(world)
    return { at: airshipPosition(dock, t), width: dock.width, height: dock.height }
  }
  if (id === 'dragon') {
    const orbit = dragonOrbit(world, world.progress.earned.airship ? mooring(world) : null)
    const { x, y, scale } = dragonPosition(orbit, t)
    return { at: [x, y + 18 * scale], width: 34 * scale, height: 37 * scale }
  }
}
