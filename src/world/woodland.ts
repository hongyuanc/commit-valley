import { frames, type Sprite } from '../art/atlas'
import { bank, onLand } from './land'
import { WIDTH, type Point, type World } from './model'
import { random } from './random'
import { roads } from './roads'

const evergreens = ['pine', 'spruce', 'fir', 'fir', 'oak'] as const
const deciduous = ['oak', 'sapling', 'poplar', 'apple', 'ancient'] as const

/** Plant from the ridge out. Protect entrances and keep open space along the paths. */
export function populate(world: Omit<World, 'flock'>): World {
  const { region, land, fields } = world
  const rng = random(region + 24)
  const routes = roads(world)
  const props = world.props.slice()
  const wilderness = world.stats.active < 90

  function plant(kind: Sprite, x: number, y: number) {
    const [, , w, h] = frames[kind]
    const margin = h <= 14 ? 2 : 4
    // Keep foreground branches and rocks away from the jetty and the duck pond.
    const [px, py] = land.pond
    if (
      x + w / 2 > px + land.poolSize - 21 &&
      x - w / 2 < px + land.poolSize + 2 &&
      y > py - 4 &&
      y - h < py + 9
    )
      return
    if (Math.abs(x - px) < 20 + w / 2 && y > py && y - h < py + 9) return
    if (
      !onLand(land, x, y, margin) ||
      bank(land, x, y) < margin + 2 ||
      routes[y * WIDTH + x] < margin
    )
      return
    if (
      fields.some(({ at: [a, b], size }) => {
        // Protect the growing rows from canopies rooted just below a plot.
        const dz = y < b ? b - y : Math.max(0, y - b - h * 0.77)
        return Math.abs(a - x) + 2 * dz < 2 * size + w * 0.28
      })
    )
      return
    for (const prop of props) {
      const [a, b] = prop.at
      const [, , pw, ph] = frames[prop.kind]
      if (Math.abs(a - x) > (w + pw) / 2) continue
      const fixed = world.props.includes(prop)
      if (fixed && y < b && b - y < pw * 0.23) return
      if (fixed && y >= b && y - b < h * 0.87) return
      if (Math.hypot(a - x, (b - y) * 1.45) < (pw + w) * 0.28) return
      if (!fixed && Math.abs(x - a) < 4 && y - b < ph * 0.4 && b - y < h * 0.4) return
    }
    props.push({ kind, at: [x, y], flip: rng.next() < 0.35 })
  }

  const groves: Point[] = [
    [46, 156],
    [48, 165],
    [117, 115],
    [89, 123],
    [162, 109],
    [201, 98],
    [234, 86],
    [268, 77],
    [315, 84],
    [351, 85],
    [393, 100],
    [422, 113],
    [465, 125],
    [503, 152],
    [515, 162],
    [380, 127],
    [483, 186],
    [383, 201],
    [340, 212],
    [249, 224],
    [140, 204],
    [118, 202],
    [222, 215],
    [294, 233],
    [469, 121],
    [86, 180],
  ]
  for (const [cx, cy] of groves) {
    const choices = cy < 125 || rng.next() < 0.38 ? evergreens : deciduous
    for (let j = 0; j < (wilderness ? 17 : 12); j++)
      plant(rng.pick(choices), cx + rng.int(-21, 21), cy + rng.int(-10, 13))
  }
  for (let j = 0; j < 148; j++) {
    const x = rng.int(27, 533),
      y = rng.int(88, 239)
    if (!onLand(land, x, y, 3)) continue
    const nearWater = bank(land, x, y) < 12
    plant(
      nearWater
        ? rng.pick(['boulder', 'rock', 'bush'])
        : rng.pick(['bush', 'sapling', 'bush', 'rock', 'shrub', 'pine']),
      x,
      y,
    )
  }
  const flock = grazingSpots(land, fields, props, routes, region, wilderness ? 5 : 2)
  return { ...world, props, flock }
}

/** Keep the sheep in visible clearings, away from paths and the crops. */
function grazingSpots(
  land: World['land'],
  fields: World['fields'],
  props: World['props'],
  routes: Float32Array,
  region: number,
  limit: number,
) {
  const rng = random(region + 457)
  const flock: Point[] = []
  for (let i = 0; i < 420 && flock.length < limit; i++) {
    const x = rng.int(45, 515)
    const y = rng.int(124, 228)
    if (!onLand(land, x, y, 6) || bank(land, x, y) < 9 || routes[y * WIDTH + x] < 5) continue
    if (
      fields.some(({ at: [u, v], size }) => Math.abs(x - u) + 2 * Math.abs(y - v) < 2 * size + 11)
    )
      continue
    if (flock.some(([u, v]) => Math.hypot(x - u, 2 * (y - v)) < 20)) continue
    if (
      props.some(({ at: [u, v], kind }) => {
        const [, , w, h] = frames[kind]
        return Math.abs(u - x) < w / 2 + 7 && y >= v - h - 2 && y < v + 11
      })
    )
      continue
    flock.push([x, y])
  }
  return flock
}
