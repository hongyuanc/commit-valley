import type { Biome } from '../world/biomes'
import { cap } from './wilds'
import { deck } from '../world/bridges'
import { frontRail } from './bridges'
import type { Theme } from '../world/themes'
import { routeShape } from '../world/roads'
import type { Point, World } from '../world/model'
import { mix } from '../world/random'
import { LOOP } from './ambient'
import { box, line, oval, type Pen } from './pixels'

interface Walker {
  x: number
  y: number
  facing: number
  step: number
  outfit: number
  cart?: boolean
}

/** Place feet by arc length so the stride doesn't speed up on short corners. */
function along(points: Point[], distance: number): Point {
  let d = distance
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1],
      [u, v] = points[i]
    const len = Math.hypot(u - x, v - y)
    if (d <= len && len > 0) return [mix(x, u, d / len), mix(y, v, d / len)]
    d -= len
  }
  return points.at(-1)!
}

export function travelers({ paths, land, stats }: World, t: number): Walker[] {
  const walkers: Walker[] = []
  function walk(points: Point[], offset: number, span: number, start: number, outfit: number) {
    const phase = (t / LOOP + start) % 1
    const progress = Math.min(1, Math.abs(phase * 2 - 1) * 1.08)
    const d = offset + span * progress
    const [x, y] = along(points, d)
    const dx = along(points, d + 1)[0] - along(points, d - 1)[0]
    walkers.push({
      x: Math.round(x),
      y: Math.round(y),
      facing: (phase < 0.5 ? -1 : 1) * (dx < 0 ? -1 : 1),
      step: Math.floor(d / 1.5) % 4,
      outfit,
    })
  }
  // Assign the crossings first, then spread the remaining walkers along
  // different streets. Short front steps and driveways don't carry traffic.
  const lanes = paths
    .filter((path) => path.crossing || path.points.length > 2)
    .sort((a, b) => Number(Boolean(b.crossing)) - Number(Boolean(a.crossing)))
  const count =
    land.young === 1
      ? 1
      : land.young === 2
        ? 2
        : 1 +
          Number(stats.active >= 8) +
          Number(stats.active > 18) +
          2 * Number(stats.active > 90) +
          Number(stats.active > 270) +
          (land.kind === 'town' && stats.active > 45 ? 3 : 0)
  for (let i = 0; i < count; i++) {
    const path = lanes[i % lanes.length]
    const points = routeShape(path)
    let length = 0
    for (let j = 1; j < points.length; j++) {
      length += Math.hypot(points[j][0] - points[j - 1][0], points[j][1] - points[j - 1][1])
    }
    const span = Math.min(path.crossing ? 66 : 54, length)
    const offset = (length - span) * (path.crossing ? 0.5 : (i * 0.382 + 0.31) % 1)
    walk(points, offset, span, (0.28 + i * 0.37) % 1, i % 4)
    if (i === 0 && path.crossing && land.young !== 1 && land.young !== 2)
      walkers.at(-1)!.cart = true
  }
  return walkers.sort((a, b) => a.y - b.y)
}

const coats = ['#d63b2a', '#3363b3', '#1b8456', '#9b4085']
const light = ['#ff9361', '#72c4f3', '#80cf63', '#ee82a6']
function handcart(p: Pen, x: number, y: number, step: number, theme: Theme, biome: Biome) {
  const dark = '#39213b',
    rim = theme === 'neon' ? '#2cf7ff' : '#ffc553'
  oval(p, x, y, 9, 2, '#28233d65')
  if (biome === 'frost') {
    // Lashed blocks of river ice on a pair of runners.
    for (const dy of [0, 3]) {
      box(p, x - 9, y - 1 - dy, 19, 2, dark)
      box(p, x - 8, y - 1 - dy, 17, 1, rim)
      for (const side of [-1, 1]) box(p, x + side * 9 - 1, y - dy - 3, 3, 2, dark)
    }
    for (const i of [-4, 3]) {
      box(p, x + i - 3, y - 10, 8, 7, dark)
      box(p, x + i - 2, y - 9, 6, 5, '#58b7dc')
      box(p, x + i - 2, y - 9, 6, 1, '#edffff')
      box(p, x + i - 1, y - 8, 1, 3, '#abffff')
      box(p, x + i + 1, y - 10, 1, 9, '#693543')
    }
    return
  }
  box(p, x - 10, y - 5, 21, 2, dark)
  box(p, x - 7, y - 10, 15, 8, dark)
  box(p, x - 6, y - 9, 13, 5, theme === 'neon' ? '#604796' : '#b55b2d')
  box(p, x - 6, y - 9, 13, 1, rim)
  box(p, x - 6, y - 6, 13, 1, rim)
  for (const i of [-4, 0, 4]) {
    oval(p, x + i, y - 11, 2, 2, dark)
    oval(p, x + i, y - 11, 1, 1, theme === 'neon' ? rim : i ? '#ffae21' : '#f6501d')
  }
  if (biome === 'glow') {
    for (const i of [-4, 3]) cap(p, x + i, y - 10, 4, 4, i === 3 ? 0 : 1)
  }
  if (biome === 'dunes') {
    for (let j = 0; j < 3; j++) {
      box(p, x - 6 + j, y - 10 - j * 2, 13 - j * 2, 2, ['#ff7746', '#823080', '#26c4b6'][j])
      box(p, x - 4 + j, y - 10 - j * 2, 1, 2, '#fff094')
    }
  }
  oval(p, x, y - 3, 4, 4, dark)
  oval(p, x, y - 3, 3, 3, '#8c492f')
  const angle = (step * Math.PI) / 4
  for (let i = 0; i < 4; i++) {
    const a = angle + (i * Math.PI) / 2
    line(p, [x, y - 3], [x + Math.cos(a) * 3, y - 3 + Math.sin(a) * 3], rim)
  }
  box(p, x - 1, y - 4, 2, 2, dark)
}
export function villager(
  p: Pen,
  { x, y, step, facing: d, outfit: i, cart }: Walker,
  theme: Theme,
  biome: Biome = 'vale',
) {
  if (cart) {
    handcart(p, x, y, step, theme, biome)
    x += d * 10
  }
  const dark = theme === 'neon' ? '#150f30' : '#482f3d'
  const mid = step % 2 === 1
  const y0 = y - (mid ? 1 : 0)
  oval(p, x + 1, y, 4, 1, '#24454161')
  box(p, x - 1, y - 3, 3, 3, dark)
  box(p, x - (mid ? 1 : 2), y - 1, 2, 2, dark)
  box(p, x + (mid ? 0 : 1), y - 1, 2, 2, dark)
  box(p, x - 2, y0 - 5, 5, 4, dark)
  box(p, x - 3 * d - 1, y0 - 5, 2, 4, '#753542')
  box(p, x - 3 * d - 1, y0 - 5, 2, 2, '#ce773a')
  box(p, x - 2, y0 - 5, 5, 3, coats[i])
  box(p, x - 1, y0 - 4, 2, 1, light[i])
  const arm = mid ? 0 : step === 0 ? 1 : -1
  box(p, x + arm - 1, y0 - 3, 2, 1, '#ffc180')
  box(p, x - 2, y0 - 10, 5, 6, dark)
  box(p, x - 3, y0 - 9, 7, 3, dark)
  box(p, x + (d === 1 ? 0 : -2), y0 - 7, 3, 3, '#ffc37c')
  box(p, x + d, y0 - 6, 1, 1, dark)
  if (theme === 'neon') {
    const color = ['#5cf8ff', '#fc67c6', '#ffc753', '#83eebb'][i]
    box(p, x - 2, y0 - 10, 5, 4, '#3d3869')
    box(p, x - 1, y0 - 10, 4, 1, '#827bb2')
    box(p, x - 2, y0 - 8, 5, 4, dark)
    box(p, x + (d === 1 ? -1 : -2), y0 - 8, 4, 2, color)
    box(p, x + d, y0 - 8, 1, 1, '#ffffff')
    box(p, x - 2, y0 - 4, 5, 2, '#514d8a')
    box(p, x - 1, y0 - 3, 2, 1, color)
  } else if (theme === 'sakura') {
    box(p, x - 2, y0 - 4, 5, 1, '#f9c15d')
    if (i % 2 === 0) {
      for (let j = 0; j < 4; j++)
        box(
          p,
          x - j - 1,
          y0 - 11 + j,
          3 + j * 2,
          1,
          j === 3 ? '#7b3c30' : j === 2 ? '#ffc25a' : '#eca34a',
        )
      box(p, x - 1, y0 - 11, 2, 1, '#ffea9e')
    } else {
      box(p, x - 1 - d, y0 - 12, 3, 3, dark)
      box(p, x - 2 * d, y0 - 9, 2, 1, '#ff6779')
    }
  } else if (i % 2 === 0) {
    box(p, x - 2, y0 - 11, 5, 4, dark)
    box(p, x - 1, y0 - 10, 3, 2, light[i])
    box(p, x - 2, y0 - 9, 5, 2, coats[i])
    box(p, x - 3, y0 - 8, 7, 1, light[i])
    box(p, x - 2 * d, y0 - 8, 1, 3, coats[i])
  } else {
    box(p, x - 2, y0 - 10, 5, 3, '#aa562d')
    box(p, x - 1, y0 - 10, 3, 1, '#f5a452')
    if (i === 3) box(p, x - 3, y0 - 8, 7, 1, '#ffe785')
  }
  if (biome === 'frost') {
    box(p, x - 3, y0 - 10, 7, 3, '#832539')
    box(p, x - 3, y0 - 9, 7, 2, '#ffefe4')
    box(p, x - 1, y0 - 12, 3, 2, '#f64834')
    box(p, x - 2, y0 - 5, 5, 1, '#fa3922')
    box(p, x - 3 * d, y0 - 5, 1, 3, '#fa3922')
  } else if (biome === 'glow' && (i % 2 === 0 || cart)) {
    cap(p, x, y0 - 9, 4, 4, i % 3)
    const u = x + 4 * d
    box(p, u - 1, y0 - 6, 3, 5, dark)
    box(p, u, y0 - 5, 1, 3, '#feff89')
  } else if (biome === 'dunes') {
    oval(p, x, y0 - 10, 3, 2, dark)
    oval(p, x, y0 - 10, 2, 1, '#fff6cc')
    box(p, x - 3, y0 - 9, 7, 1, '#22b1a5')
    box(p, x - 3 * d, y0 - 9, 1, 4, '#fff1a6')
  }
}

/** Outpost walkers are in front of the island, behind the near rail. */
export function crossings(p: Pen, world: World, t: number, mask: boolean) {
  const { theme } = world
  if (world.stats.active >= 7) {
    world.outposts.forEach(({ bridge }, i) => {
      const phase = (t / LOOP + 0.18 + 0.5 * i) % 1
      const f = 0.1 + 0.8 * Math.abs(2 * phase - 1)
      const [x, y] = deck(bridge, f)
      const distance = Math.hypot(bridge.to[0] - bridge.from[0], bridge.to[1] - bridge.from[1])
      villager(
        p,
        {
          x: Math.round(x),
          y: Math.round(y),
          facing: phase < 0.5 ? -1 : 1,
          step: Math.floor((f * distance) / 1.5) % 4,
          outfit: i + 1,
          cart: i === 0 && !world.land.crossings.length && !!world.progress.earned.market,
        },
        theme,
        world.biome,
      )
      if (mask) p.globalCompositeOperation = 'destination-out'
      frontRail(p, bridge, theme)
      if (mask) p.globalCompositeOperation = 'source-over'
    })
  }
}
