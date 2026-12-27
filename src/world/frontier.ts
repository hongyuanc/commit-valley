import { hillside } from './foundations'
import type { Chapter } from '../data/calendar'
import type { Sprite } from '../art/atlas'
import type { Field, Path, Point, Prop, World } from './model'
import type { Progress, Reward } from './progression'
import { random } from './random'
import { regionFor } from './regions'
import { outline, type Terrain, type River } from './terrain'
import { HEIGHT } from './model'

/** The original homestead expands around its hearth. A second patch of
 * ground rises to the west, then a river valley opens around both parcels.
 * The six regional landforms take over once the settlement becomes a town. */
export function frontier(seed: number, progress: Progress): Terrain {
  const {
    stage: { level },
    earned,
  } = progress
  if (level > 3) throw new Error('Expected a frontier stage')
  const kind = regionFor(seed)
  const { ridge, ...soil } = outline(seed, kind)
  const rng = random(seed + 1107)
  const x = 285 + rng.int(-6, 6),
    y = 140 + rng.int(-4, 4)
  const land: Terrain = {
    kind,
    ...soil,
    young: level as 1 | 2 | 3,
    seat: [x, y],
    peaks: [],
    crossings: [],
  }
  if (level === 1 || level === 2) {
    const wide = level === 2
    const reach = x + (wide ? 152 : 88)
    const west = x - (wide ? 81 : 94)
    ridge(
      [
        [west, y + 11],
        [x - 63, y - 16],
        [x - 8, y - 42],
        [x + 52, y - 21],
        ...(wide ? [[x + 118, y - 17] as Point] : []),
        [reach, y + 15],
      ],
      [
        [west, y + 11],
        [x - 63, y + 42],
        [x - 18, y + 65],
        [x + 45, y + 56],
        ...(wide ? [[x + 118, y + 44] as Point] : []),
        [reach, y + 15],
      ],
      wide ? 32 : 28,
    )
    land.fire = [x + 19, y + 21]
    if (wide || earned.bridge) {
      const center = x - (wide ? 136 : 148)
      const radius = wide ? 43 : 26
      const edge = center + radius
      ridge(
        [
          [center - radius, y + 21],
          [center - 7, y - (wide ? 20 : 6)],
          [edge, y + 10],
        ],
        [
          [center - radius, y + 21],
          [center + 3, y + (wide ? 56 : 39)],
          [edge, y + 10],
        ],
        wide ? 23 : 16,
      )
      if (wide && earned.ancient) hillside(land.north, 'worldTree', [center, y + 11])
      else if (earned.tower) hillside(land.north, 'tower', [center, y + 15])
      land.crossings.push({ from: [edge - 13, y + 14], to: [west + 16, y + 14], style: 'rope' })
    }
    if (!wide && earned.ancient) hillside(land.north, 'worldTree', [x + 47, y + 6])
    return land
  }
  // Young villages leave room at both sides of the valley for the next expansion.
  const high = rng.int(290, 332)
  const reach = rng.int(476, 496)
  const ford = rng.int(181, 206)
  land.seat = [high, rng.int(121, 132)]
  const lake = kind === 'lake' || kind === 'forest'
  const islands = kind === 'islands'
  const west = rng.int(61, 79)
  const left: Point[] = [
    [west, 151],
    [100, 115],
    [ford - 44, 90],
  ]
  const right: Point[] = [
    [high - 45, 94],
    [high + 15, 70],
    [408, 98],
    [reach - 15, 131],
    [reach, 151],
  ]
  const low: Point[] = [
    [west, 151],
    [106, 187],
    [ford - 45, 208],
  ]
  const front: Point[] = [
    [262, 220],
    [330, 236],
    [401, 213],
    [448, 196],
    [reach, 151],
  ]
  if (islands) {
    ridge([...left, [ford - 14, 147]], [...low, [ford - 14, 147]], 37)
    ridge([[ford + 13, 143], ...right], [[ford + 13, 143], ...front], 38)
    land.crossings.push({ from: [ford - 30, 148], to: [ford + 30, 145], style: 'rope' })
  } else {
    ridge([...left, [ford, 83], ...right], [...low, [ford, 222], ...front], 24)
    if (lake) {
      const rx = kind === 'lake' ? 58 : 39
      land.pool = { at: [ford + 12, 151], rx, ry: Math.round(rx * 0.48) }
    } else {
      const river: River = {
        center: [],
        radius: [],
        source: [ford, 92],
        bend: [ford + 12, 172],
        falls: ford - 4,
      }
      for (let v = 0; v < HEIGHT; v++) {
        const swing = Math.sin(((v - 150) * Math.PI) / 48)
        river.center[v] = v > 204 ? ford - 4 : ford + Math.round(swing * 13)
        river.radius[v] = 13 + Math.round(5 * Math.abs(swing))
      }
      land.river = river
      land.crossings.push({ from: [ford - 30, 153], to: [ford + 30, 146], style: 'arch' })
    }
  }
  if (kind === 'mountain' || kind === 'river')
    land.peaks = [
      [ford + 6, 103],
      [ford - 19, 109],
    ]
  return land
}

/** Room for a tent, an open fire, the first two gardens and their paths.
 * A tiny shelf supports early streak rewards, even before day 25. */
export function homestead(land: Terrain, progress: Progress, chapters: Chapter[]) {
  const {
    earned,
    stage: { level },
  } = progress
  const [x, y] = land.seat
  const wide = level === 2
  const sites: World['sites'] = []
  const order = chapters.toSorted((a, b) => b.total - a.total || b.active - a.active)
  const props: Prop[] = []
  const paths: Path[] = []
  const fields: Field[] = []
  function site(kind: Sprite, at: Point, reward?: Reward) {
    const prop = { kind, at, chapter: order[sites.length], reward }
    sites.push(prop)
    props.push(prop)
  }
  if (earned.cottage) site('cottage', [x, y], 'cottage')
  else if (earned.camp) site('camp', [x, y], 'camp')
  else site('tent', [x, y])
  if (wide || earned.bridge) {
    const cx = x - (wide ? 136 : 148)
    if (wide && earned.ancient) {
      site('worldTree', [cx, y + 11], 'ancient')
      if (earned.tower) site('tower', [x + 40, y + 6], 'tower')
    } else if (earned.tower) site('tower', [cx, y + 15], 'tower')
    else if (wide) site('apple', [cx, y + 11])
    else props.push({ kind: 'fir', at: [cx - 5, y + 15] })
    const crossing = land.crossings[0]
    paths.push({ width: 3, points: [crossing.from, crossing.to], crossing })
    paths.push({ width: 3, points: [crossing.to, [x - 29, y + 14], [x - 12, y + 5], [x, y + 2]] })
  }
  if (wide) {
    const together = Boolean(earned.ancient && earned.tower)
    const right: Point = [x + (together ? 85 : 73), y + 6]
    if (earned.mill) site('mill', right, 'mill')
    else site('cabin', right)
    if (earned.observatory)
      site('observatory', together ? [x + 124, y + 20] : [x + 114, y + 27], 'observatory')
    fields.push({ at: [x - 136, y + 31], size: 7, crop: 'greens' })
  } else if (earned.ancient) site('worldTree', [x + 47, y + 6], 'ancient')
  if (earned.district) site('homestead', [x - 43, y + 6], 'district')
  if (earned.wheat) fields.push({ at: [x - 24, y + 36], size: 10, crop: 'wheat' })
  paths.push({
    width: level === 1 ? 1 : 3,
    points: [
      [x - 10, y + 3],
      [x + 2, y + 13],
      [x + 27, y + 12],
      [x + (wide ? 68 : 39), y + 6],
    ],
  })
  return { sites, props, fields, paths }
}

/** Approach the young market from both banks. The pond road follows the
 * shore, whereas the ferry road terminates directly on each landing. */
export function frontierRoads(land: Terrain, main: number, lane: number): Path[] {
  const [x, y] = land.seat
  const paths: Path[] = []
  const street = (width: number, ...points: Point[]) => paths.push({ width, points })
  const middle: Point = [x - 4, 160]
  const east: Point = [408, 151]
  street(main, middle, [x + 50, 158], east, [442, 143], [462, 154])
  street(lane, middle, [x - 10, y + 12], land.seat)
  street(lane, middle, [x - 19, 186], [349, 202], [397, 181], east)
  if (land.pool) {
    const {
      at: [cx, cy],
      rx,
      ry,
    } = land.pool
    const west: Point = [cx - rx - 21, cy]
    const east: Point = [cx + rx + 23, cy]
    street(
      lane,
      west,
      [cx - rx, cy - ry - 6],
      [cx, cy - ry - 15],
      [cx + rx, cy - ry - 6],
      east,
      middle,
    )
    street(
      main,
      [104, 152],
      west,
      [cx - rx, cy + ry + 6],
      [cx, cy + ry + 17],
      [cx + rx, cy + ry + 6],
      east,
    )
  } else {
    const { from, to } = land.crossings[0]
    street(main, [98, 148], [130, 155], from)
    street(main, to, [to[0] + 19, 152], middle)
  }
  return paths
}
