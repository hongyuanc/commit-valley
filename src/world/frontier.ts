import { hillside } from './foundations'
import type { Chapter } from '../data/calendar'
import type { Sprite } from '../art/atlas'
import type { Field, Path, Point, Prop, World } from './model'
import type { Progress, Reward } from './progression'
import { foundingPlots } from './founding'
import { regionFor } from './regions'
import { outline, type Terrain } from './terrain'

/** Grow outward around the original fire. The western shelf can arrive
 * early for a bridge or the first wheat harvest. */
export function frontier(seed: number, progress: Progress): Terrain {
  const {
    stage: { level },
    earned,
  } = progress
  if (level !== 1 && level !== 2) throw new Error('Expected a frontier stage')
  const kind = regionFor(seed)
  const { ridge, ...soil } = outline(seed, kind)
  const { buildings } = foundingPlots(seed)
  const [x, y] = buildings.cottage
  const land: Terrain = {
    kind,
    ...soil,
    young: level,
    seat: [x, y],
    peaks: [],
    crossings: [],
    pool: { at: [424, 166], rx: 26, ry: 16 },
    fire: [x - 40, y + 17],
  }
  const wide = level === 2
  const west = wide ? 150 : 165
  const reach = wide ? 520 : 510
  ridge(
    [
      [west, 156],
      [215, wide ? 111 : 124],
      [x - 37, wide ? 73 : 95],
      [x + 42, 96],
      [441, 116],
      [reach, 158],
    ],
    [
      [west, 156],
      [west + 13, 174],
      [222, 198],
      [x - 14, wide ? 227 : 213],
      [412, 205],
      [reach, 158],
    ],
    wide ? 32 : 28,
  )
  if (earned.tower) hillside(land.north, 'tower', buildings.tower)
  if (wide || earned.bridge || earned.wheat) {
    const edge = wide ? 131 : 120
    ridge(
      [
        [wide ? 24 : 33, 158],
        [70, wide ? 109 : 132],
        [edge - 18, 139],
        [edge, 153],
      ],
      [
        [wide ? 24 : 33, 158],
        [58, wide ? 199 : 193],
        [82, wide ? 209 : 201],
        [98, wide ? 194 : 191],
        [edge, 153],
      ],
      wide ? 24 : 19,
    )
    if (earned.mill) hillside(land.north, 'mill', buildings.mill)
    land.crossings.push({ from: [edge - 17, 155], to: [west + 13, 158], style: 'rope' })
  }
  return land
}

export function homestead(land: Terrain, progress: Progress, chapters: Chapter[], seed: number) {
  const { earned } = progress
  const { buildings, wheat, greens } = foundingPlots(seed)
  const [x, y] = land.seat
  const sites: World['sites'] = []
  const order = chapters.toSorted((a, b) => b.active - a.active || b.total - a.total)
  const props: Prop[] = []
  const paths: Path[] = []
  const fields: Field[] = []
  function site(kind: Sprite, at: Point, reward?: Reward) {
    const prop = { kind, at, chapter: order[sites.length], reward }
    sites.push(prop)
    props.push(prop)
  }
  const cart: Point = [x - 93, y + 18]
  props.push(
    { kind: land.kind === 'forest' ? 'spruce' : 'peak', at: [x - 67, y - 23] },
    { kind: 'fir', at: [x - 98, y - 9] },
    { kind: 'blossom', at: [x - 43, y - 7] },
    { kind: 'wagon', at: cart },
    { kind: 'spruce', at: [418, 136] },
  )
  if (earned.cottage) site('cottage', land.seat, 'cottage')
  else if (earned.camp) site('camp', land.seat, 'camp')
  else site('tent', land.seat)
  if (earned.tower) site('tower', buildings.tower, 'tower')
  if (earned.wheat) fields.push(wheat)
  if (earned.garden) {
    fields.push(greens)
    site('cabin', buildings.cabin)
  }
  if (earned.mill) site('mill', buildings.mill, 'mill')
  if (land.crossings.length) {
    const crossing = land.crossings[0]
    if (!earned.mill) props.push({ kind: 'apple', at: [76, 147] })
    paths.push({ width: 3, points: [crossing.from, crossing.to], crossing })
    paths.push({ width: 3, points: [[67, 150], [86, 154], crossing.from] })
    paths.push({ width: 3, points: [crossing.to, [213, 151], [249, 162]] })
  }
  paths.push({ width: 2, points: [cart, [249, 162], [x - 37, y + 5], [x - 7, y + 3]] })
  if (earned.tower)
    paths.push({
      width: 3,
      points: [buildings.tower, [458, 147], [422, 139], [388, 146], [x + 8, y + 5]],
    })
  paths.push({
    width: earned.garden ? 3 : 2,
    points: [
      [x - 8, y + 3],
      [x + 12, y + 18],
      [369, 182],
      [393, 166],
    ],
  })
  return { sites, props, fields, paths, neighbors: [] }
}
