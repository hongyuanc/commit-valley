import { frames, type Sprite } from '../art/atlas'
import { bank, onLand, reserved } from './land'
import { HEIGHT, WIDTH, type Point, type World } from './model'
import { grain, random } from './random'

const evergreens = ['pine', 'spruce', 'fir', 'fir', 'oak'] as const
const deciduous = ['oak', 'sapling', 'poplar', 'apple', 'ancient'] as const

/** Plant from the ridge out. Protect entrances and keep open space along the paths. */
export function populate(world: Omit<World, 'flock'>, routes: Float32Array): World {
  const { region, land, fields } = world
  const rng = random(region + 24)
  const props = world.props.slice()
  const wilderness = world.progress.scores.active < 90
  const forest = land.kind === 'forest' && !land.young

  // Reserve pasture before planting. Dense forests shouldn't hide a reward.
  const yards = world.neighbors
  const flock = world.progress.earned.sheep ? grazingSpots(world, routes) : []

  function plant(kind: Sprite, x: number, y: number, orchard = false) {
    // The island canopy is wider and taller than the atlas tree it replaces.
    const palm =
      land.kind === 'islands' && !land.fire && ['fir', 'spruce', 'oak', 'poplar'].includes(kind)
    const w = palm ? 37 : frames[kind][2],
      h = palm ? 38 : frames[kind][3]
    if (flock.some(([u, v]) => Math.abs(u - x) < w / 2 + 7 && y >= v - 6 && y - h < v + 3)) return
    if (yards.some(({ at: [u, v] }) => Math.abs(x - u) < w / 2 + 10 && y >= v - 9 && y - h < v + 3))
      return
    const margin = h <= 14 ? 2 : 4
    if (reserved(land, x, y, Math.round(w / 3)) || x - w / 2 < 0 || x + w / 2 >= WIDTH) return
    if (land.fire) {
      const [a, b] = land.fire
      if (Math.abs(x - a) < 38 + w / 2 && y > b && y - h < b + 17) return
      if (h > 20 && Math.abs(x - land.seat[0]) < 42 && Math.abs(y - land.seat[1]) < 39) return
    }
    if (land.square) {
      const [a, b] = land.square
      if (Math.abs(x - a) < 78 + w / 2 && y > b && y - h < b + 20) return
    }
    if (land.pool) {
      const {
        at: [px, py],
        rx,
      } = land.pool
      if (land.kind === 'lake' && !land.young && y < py) {
        // Allow sky between the outer clouds and the nearest treetops.
        const [u, v] = land.peaks[0]
        if (y - h < v - 35 && Math.abs(x - u) < 40 + w / 2) return
        if (y < v && Math.abs(x - u) < 9 + w / 2) return
      }
      if (Math.abs(x - px) < rx + w / 2 && y > py && y - h < py + 10) return
    }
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
        return Math.abs(a - x) + 2 * dz < 2 * size + w * 0.4
      })
    )
      return
    for (const prop of props) {
      const [a, b] = prop.at
      const [, , pw, ph] = frames[prop.kind]
      if (Math.abs(a - x) > (w + pw) / 2) continue
      const fixed = world.props.includes(prop) || Boolean(prop.reward)
      // Frame the roof and flag against open sky.
      if (
        prop === world.sites[0] &&
        y < b &&
        h > 14 &&
        y - h < b - ph + 16 &&
        Math.abs(a - x) < pw * 0.48 + w * 0.4
      )
        return
      if (fixed && y < b && b - y < pw * 0.23) return
      if (fixed && y >= b && y - b < h * 0.87) return
      if (Math.hypot(a - x, (b - y) * 1.45) < (pw + w) * 0.28) return
      if (!fixed && Math.abs(x - a) < 4 && y - b < ph * 0.4 && b - y < h * 0.4) return
    }
    if (orchard) props.push({ kind, at: [x, y], reward: 'orchard', flip: (x + y) % 2 === 1 })
    else props.push({ kind, at: [x, y], flip: grain(x, y, region + 24) < 0.35 })
    return true
  }

  // Reserve a short row of fruit trees before the wild groves go in.
  // Look near the garden first, then around a successful planting.
  if (world.progress.earned.orchard) {
    const fruit = random(region + 782)
    let [u, v] = fields.find((f) => f.crop === 'greens')?.at ?? land.seat
    let count = 0
    for (let i = 0; i < 480 && count < 3; i++) {
      const nearby = i % 6 !== 5
      const reach = count ? 29 : 66
      const x = nearby ? u + fruit.int(-reach, reach) : fruit.int(35, 525)
      const y = nearby ? v + fruit.int(-20, 20) : fruit.int(106, 224)
      if (!plant('apple', x, y, true)) continue
      count++
      u = x
      v = y
    }
    // Narrow peninsulas have few valid roots. Finish the row with a
    // deterministic sweep if the sampled clearings were too small.
    if (count < 3) {
      for (let x = 13; x < WIDTH - 13 && count < 3; x += 3) {
        for (let y = land.north[x] + 5; y < land.south[x] - 4 && count < 3; y += 3) {
          if (plant('apple', x, y, true)) count++
        }
      }
    }
  }

  // Follow this seed's headlands. Dense forests wrap around the back of
  // every clearing, while trading towns keep their approaches open.
  const groves: Point[] = []
  const spacing = land.fire ? 37 : forest ? 19 : land.kind === 'town' ? 49 : 31
  for (let x = 28; x < 534; x += rng.int(spacing - 6, spacing + 8)) {
    if (land.south[x] - land.north[x] < 12) continue
    groves.push([x, land.north[x] + rng.int(6, 21)])
    if (rng.next() < (forest ? 0.91 : 0.58)) groves.push([x, land.south[x] - rng.int(6, 17)])
  }
  for (let i = 0; i < (land.fire ? 2 : forest ? 20 : wilderness ? 11 : 5); i++) {
    const x = rng.int(40, 520)
    if (land.south[x] > land.north[x] + 32)
      groves.push([x, rng.int(land.north[x] + 16, land.south[x] - 15)])
  }
  for (const [cx, cy] of groves) {
    // A blocked planting must not reshuffle all the following groves.
    const grove = random(region + cx * HEIGHT + cy)
    const choices =
      cy < 110 || land.kind === 'mountain' || grove.next() < (forest ? 0.49 : 0.26)
        ? evergreens
        : deciduous
    for (let j = 0; j < (land.fire ? 10 : forest ? 20 : wilderness ? 15 : 11); j++)
      plant(grove.pick(choices), cx + grove.int(-22, 22), cy + grove.int(-10, 12))
  }
  const scatter = random(region + 25)
  for (let j = 0; j < 148; j++) {
    const x = scatter.int(27, 533),
      y = scatter.int(88, 239)
    if (!onLand(land, x, y, 3)) continue
    const nearWater = bank(land, x, y) < 12
    plant(
      nearWater
        ? scatter.pick(['boulder', 'rock', 'bush'])
        : scatter.pick(['bush', 'sapling', 'bush', 'rock', 'shrub', 'pine']),
      x,
      y,
    )
  }
  return { ...world, props, flock }
}

/** Keep the sheep in visible clearings, away from paths and the crops. */
function grazingSpots(
  { land, fields, props, region, progress, neighbors: yards }: Omit<World, 'flock'>,
  routes: Float32Array,
) {
  const limit = progress.scores.weeks >= 6 ? 5 : 3
  const rng = random(region + 457)
  const flock: Point[] = []
  const green = props.filter(({ kind }) => kind === 'market' || kind === 'fountain')
  for (let i = 0; i < 720 && flock.length < limit; i++) {
    const x = land.young === 2 ? rng.int(141, 405) : rng.int(45, 515)
    const y = rng.int(124, 228)
    if (reserved(land, x, y, 6) || !onLand(land, x - 5, y, 2) || !onLand(land, x + 5, y, 2))
      continue
    if (!onLand(land, x, y, 6) || bank(land, x, y) < 9 || routes[y * WIDTH + x] < 5) continue
    if (
      fields.some(({ at: [u, v], size }) => Math.abs(x - u) + 2 * Math.abs(y - v) < 2 * size + 11)
    )
      continue
    // Graze together when there is room. Leave the paved market to
    // foot traffic and use a second clearing only on narrow headlands.
    if (
      yards.some(
        ({ at: [u, v], kind }) =>
          Math.abs(u - x) < 17 && y >= v - (kind === 'house' ? 32 : 23) && y <= v + 7,
      )
    )
      continue
    if (green.some(({ at: [u, v] }) => Math.hypot(x - u, 2 * (y - v)) < 49)) continue
    if (
      !land.fire &&
      flock.length &&
      i < 620 &&
      flock.every(([u, v]) => Math.hypot(x - u, 2 * (y - v)) > 54)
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
