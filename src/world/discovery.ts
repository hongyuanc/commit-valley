import { deck } from './bridges'
import { frames, type Sprite } from '../art/atlas'
import { outpostDoor, mooring, type Mooring } from './islets'
import type { Point, World } from './model'
import type { Reward } from './progression'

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

export function dragonPosition([u, v]: Point, t: number) {
  const angle = (t * Math.PI) / 6 + 0.42
  const depth = Math.sin(angle)
  const r = Math.min(108, u - 23, 537 - u)
  const x = Math.round(u + r * Math.cos(angle))
  const y = Math.round(
    Math.max(32, Math.min(37, v - 86)) + 10 * depth + 2 * Math.sin(t * Math.PI * 3),
  )
  return { x, y, behind: depth < 0 }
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
    const { x, y } = dragonPosition(world.land.seat, t)
    return { at: [x, y + 18], width: 34, height: 37 }
  }
}
