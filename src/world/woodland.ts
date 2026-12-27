import { frames, type Sprite } from '../art/atlas'
import { bank, onLand } from './land'
import { WIDTH, type Point, type World } from './model'
import { random } from './random'
import { roads } from './roads'

const evergreens = ['pine', 'spruce', 'fir', 'fir', 'oak'] as const
const deciduous = ['oak', 'sapling', 'poplar', 'apple', 'ancient'] as const

/** Plant from the ridge out. Protect entrances and keep open space along the paths. */
export function populate(world: World) {
  const { seed, land, fields } = world
  const rng = random(seed + 24)
  const routes = roads(world)
  const props = world.props.slice()

  function plant(kind: Sprite, x: number, y: number) {
    const [, , w, h] = frames[kind]
    const margin = h <= 14 ? 2 : 4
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
    [50, 150],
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
    [483, 186],
    [383, 201],
    [340, 212],
    [249, 224],
    [149, 207],
    [86, 180],
  ]
  for (const [cx, cy] of groves) {
    const choices = cy < 125 || rng.next() < 0.38 ? evergreens : deciduous
    for (let j = 0; j < 8; j++)
      plant(rng.pick(choices), cx + rng.int(-21, 21), cy + rng.int(-10, 13))
  }
  for (let j = 0; j < 230; j++) {
    const x = rng.int(27, 533),
      y = rng.int(88, 239)
    if (!onLand(land, x, y, 3)) continue
    const nearWater = bank(land, x, y) < 12
    plant(
      nearWater
        ? rng.pick(['boulder', 'rock', 'bush'])
        : rng.pick(['bush', 'bush', 'sapling', 'rock', 'shrub']),
      x,
      y,
    )
  }
  return { ...world, props }
}
