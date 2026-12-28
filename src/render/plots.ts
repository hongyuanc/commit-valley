import { contactFor } from '../art/architecture'
import { entrance } from '../art/entrances'
import { dry } from '../world/land'
import type { Point, Prop, World } from '../world/model'
import type { Theme } from '../world/themes'

export type Support = (x: number, y: number) => boolean
export type Plot = NonNullable<ReturnType<typeof plot>>

/** Fit a sill under the visible wall, ignoring roof overhangs. A pair of
 * 2:1 sweeps fills small gaps between the beams, steps and corners. */
export function plot(prop: Prop, theme: Theme, solid: Support) {
  const {
    kind,
    at: [x, y],
  } = prop
  const contact = contactFor(kind, theme)
  const spec = entrance(kind, theme)
  if (!contact || !spec) return
  const { base, half, dx } = spec
  const first = x + contact[0]
  const wall = contact.slice(1).map((rise) => y - rise)
  const last = first + wall.length - 1
  const sill = wall.slice()
  for (const dir of [1, -1]) {
    for (let j = 1; j < sill.length; j++) {
      const i = dir === 1 ? j : sill.length - 1 - j
      sill[i] = Math.max(sill[i], Math.max(sill[i - dir], sill[i - 2 * dir] ?? sill[i - dir]) - 1)
    }
  }
  const level = (u: number) =>
    u < first
      ? sill[0] - Math.ceil((first - u) / 2)
      : u > last
        ? sill.at(-1)! - Math.ceil((u - last) / 2)
        : sill[u - first]
  const door = x + dx
  const slope = level(door + half) - level(door - half)
  const tilt = Math.abs(slope) >= 3 ? Math.sign(slope) : 0
  const court = kind === 'keep' || kind === 'scaffold'
  // Keep an exit clear between a civic stair and a tight bank. Near
  // water, drop a course before making the last few steps narrower.
  let rise = court ? 8 : base === 'stone' ? 4 : half ? 2 : 0
  while (
    rise > 2 &&
    (!solid(door, level(door) + rise + 3) || sill.some((y, i) => !solid(first + i, y + rise)))
  )
    rise -= 2
  const landing: Point = [door - tilt * Math.floor(rise / 2), level(door) + rise + 2]
  return { prop, base, court, solid, half, first, last, door, wall, level, rise, tilt, landing }
}

/** The survey and the renderer share one coordinate system, including
 * when the complete scene is mirrored at the end. */
export function plotsFor(world: World) {
  const solid: Support = (x, y) => dry(world.land, x, y, 1)
  // Full towns can have more homes than calendar chapters. Each still
  // needs its own foundation and a walk from its door to the street.
  const buildings = world.land.fire ? world.sites : world.props
  return buildings.map((prop) => plot(prop, world.theme, solid)).filter((lot) => lot !== undefined)
}
