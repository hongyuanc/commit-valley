import type { Sprite } from '../art/atlas'
import { chapters, stats, type Calendar, type Chapter, type Stats } from '../data/calendar'
import { makeLand, bank, onLand } from './land'
import type { Field, Land, Path, Point, Prop, World } from './model'
import { hash, random } from './random'
import { populate } from './woodland'

export const VERSION = 1
const theme = 'meadow'
const houses = ['cottage', 'gables', 'homestead', 'cabin', 'thatch'] as const

function landmark(year: Stats): Sprite {
  if (!year.total) return 'ruins'
  if (year.active < 14 && year.total < 80) return 'treehouse'
  if (year.peak >= 35 && year.active < 100) return 'observatory'
  if (year.total >= 1000 && year.active >= 110) return 'keep'
  if (year.total >= 350 || year.best >= 12) return 'hall'
  return 'chapel'
}

/** Hand-composed neighborhoods preserve a legible skyline. Their inhabitants and detail vary. */
function settlements(land: Land, year: Stats, spans: Chapter[], seed: number) {
  const rng = random(seed)
  const varietyRng = random(seed + 47)
  const queue = spans.toSorted((a, b) => b.total - a.total || b.active - a.active)
  const sites: World['sites'] = []
  const extras: Prop[] = []
  function variety(pool: readonly Sprite[]) {
    const fresh = pool.filter((kind) => !sites.some((s) => s.kind === kind))
    return varietyRng.pick(fresh.length ? fresh : pool)
  }
  const choose = (chapter: Chapter, productive: Sprite): Sprite => {
    if (chapter.total === 0) return variety(['blossom', 'ancient', 'spruce', 'apple', 'oak'])
    if (chapter.total < 7) return variety(['apple', 'tent', 'blossom', 'ancient'])
    if (chapter.total < 21)
      return variety(['cabin', 'tent', 'thatch', 'apple', 'market', 'cottage'])
    if (chapter.total < 60) return variety(houses)
    if (sites.some((s) => s.kind === productive)) return variety(houses)
    return productive
  }
  const site = (index: number, kind: Sprite, x: number, y: number) => {
    sites.push({ at: [x, y], kind, chapter: queue[index] })
  }
  const strongest = landmark(year)
  const dense = year.total >= 3000 && year.active >= 180
  const hill = rng.int(268, 286)
  const westHall = dense && (seed & 4) !== 0
  const orchardSide = (seed & 8) !== 0
  const village = year.active >= 24 || year.total >= 150
  const west = land.bridge[0] - rng.int(46, 54)
  const east = rng.int(443, 456)
  const millWest = rng.next() > 0.33
  const farm = year.total >= 120 ? 'barn' : year.total >= 12 ? 'cottage' : 'apple'
  const main = year.total >= 110 ? 'mill' : year.total >= 12 ? 'barn' : 'cabin'
  const spire =
    year.best >= 12
      ? 'tower'
      : strongest === 'ruins' || (year.total >= 80 && year.total < 140)
        ? 'treehouse'
        : 'ruins'
  site(0, strongest, hill, 102)
  const gate: Point = strongest === 'keep' ? [hill - 22, 122] : [hill - 4, sites[0].at[1] - 2]
  site(1, millWest ? main : farm, west, 140)
  site(2, millWest ? farm : main, east, 138)
  site(3, spire, rng.int(373, 389), rng.int(103, 110))
  site(4, choose(queue[4], westHall ? 'hall' : 'inn'), rng.int(215, 223), rng.int(144, 148))
  site(
    5,
    choose(queue[5], dense ? (westHall ? 'inn' : 'hall') : 'bakery'),
    rng.int(347, Math.min(357, sites[3].at[0] - 21)),
    rng.int(130, 139),
  )
  site(6, choose(queue[6], dense ? 'bakery' : 'homestead'), rng.int(302, 311), rng.int(149, 154))
  site(
    7,
    year.total >= 700 ? 'fountain' : village ? 'well' : 'blossom',
    rng.int(263, 274),
    rng.int(164, 168),
  )
  site(
    8,
    choose(queue[8], orchardSide ? 'smithy' : dense ? 'gables' : 'cottage'),
    rng.int(245, 253),
    rng.int(200, 208),
  )
  site(
    9,
    choose(queue[9], orchardSide ? (dense ? 'gables' : 'cottage') : 'smithy'),
    rng.int(292, 302),
    rng.int(211, 220),
  )
  site(10, choose(queue[10], dense ? 'thatch' : 'gables'), rng.int(478, 485), rng.int(168, 174))
  site(11, choose(queue[11], 'market'), rng.int(318, 328), rng.int(180, 185))
  site(
    12,
    choose(queue[12], dense ? 'chapel' : 'thatch'),
    Math.min(60, west - 40),
    rng.int(151, 156),
  )

  const add = (kind: Sprite, x: number, y: number, flip = false) =>
    extras.push({
      at: [x, Math.min(land.south[x] - 3, Math.max(land.north[x] + 2, y))],
      kind,
      flip,
    })
  const source = land.river[100]
  add('peak', source + rng.int(7, 24), rng.int(97, 104))
  add('crag', source - rng.int(17, 33), rng.int(100, 109), true)
  if (year.quiet > 20) add('peak', rng.int(318, 335), rng.int(84, 92), true)
  if (year.total >= 550 && queue[11].total >= 20) add('wagon', 351, 179)
  if (dense) {
    add('tower', hill + 48, 96)
    add('market', 396, 138, true)
    add('cabin', 385, 207)
  }
  if (!village) {
    add('fir', 196, 129)
  }
  add('blossom', hill - 44, 111)
  add('spruce', east - 30, 125)
  add('apple', 270, 226)
  add('poplar', west + 26, 131)
  if (village) add('blossom', land.bridge[0] + 30, 153)
  add('poplar', land.river[214] - 23, 213)
  add(rng.pick(['blossom', 'oak']), 461, 192)
  return { sites, extras, gate }
}

function farmland(land: Land, year: Stats, seed: number) {
  const rng = random(seed + 142)
  const fields: Field[] = []
  function sow(x: number, y: number, size: number, crop: Field['crop']) {
    for (let r = size; r >= 7; r--) {
      const tips: Point[] = [
        [x - 2 * r, y],
        [x + 2 * r, y],
        [x, y - r],
        [x, y + r + 2],
      ]
      if (tips.every(([u, v]) => onLand(land, u, v, 4) && bank(land, u, v) > 2)) {
        fields.push({ at: [x, y], size: r, crop })
        break
      }
    }
  }
  if (year.total > 0) sow(85, 171, year.total > 35 ? 15 : 10, 'wheat')
  if (year.total > 28) sow(126, 184, rng.int(10, 13), rng.pick(['greens', 'pumpkins']))
  if (year.total > 140) sow(445, 159, rng.int(9, 12), rng.pick(['wheat', 'greens']))
  if (year.active > 85) sow(348, 201, rng.int(10, 13), rng.pick(['wheat', 'pumpkins']))
  return fields
}

function trails(land: Land, sites: World['sites'], gate: Point, year: Stats, seed: number): Path[] {
  const rng = random(seed + 16)
  const [bridge] = land.bridge
  const [west] = sites[1].at
  const [east] = sites[2].at
  const [inn, shop, home, square, first, last, far, market] = sites.slice(4).map((s) => s.at)
  const road = year.best >= 20 ? 7 : year.active >= 36 ? 5 : 3
  const paths: Path[] = []
  const lane = (width: number, ...points: Point[]) => paths.push({ points, width })
  lane(
    road,
    sites[12].at,
    [west - 5, 143],
    [bridge - 20, 146],
    [bridge, 151],
    [bridge + 20, 156],
    [bridge + 37, 163],
    [inn[0], inn[1] + 3],
    [square[0] - 16, 166],
    [square[0], 170],
    [home[0], home[1] + 3],
    [shop[0], shop[1] + 3],
    [388, 147],
    [east - 4, 141],
    [471, 150],
    [far[0] + 20, 159],
    [far[0] + 18, Math.min(174, land.south[far[0] + 18] - 4)],
    [far[0], far[1] + 2],
  )
  lane(road, gate, [gate[0] + rng.int(-3, 7), 134], [square[0] - 14, 148], [square[0] - 16, 166])
  if (year.active > 10) {
    lane(
      Math.max(3, road - 1),
      [square[0], 170],
      [288, 175],
      [market[0], market[1] + 6],
      [350, 185],
      [370, 171],
      [372, 146],
    )
    lane(4, [bridge - 28, 145], [111, 161], [122, 168], [139, 172], [151, 187], [152, 196])
    lane(
      Math.max(3, road - 2),
      [square[0] - 16, 166],
      [235, 173],
      [224, 186],
      [230, 201],
      [first[0] - 4, first[1] + 3],
      [267, 216],
      [last[0], last[1] + 5],
      [320, 214],
      [market[0], market[1] + 6],
    )
    lane(3, sites[3].at, [378, 128], [390, 146])
  } else {
    lane(3, [258, 164], [229, 181], [first[0], first[1] + 3])
  }
  return paths
}

/** The handle fixes the geography. Each dated snapshot determines what grows here. */
export function generate({ login, days }: Calendar): World {
  const identity = hash([theme, VERSION, login.toLowerCase()].join(':'))
  const seed = hash([identity, ...days.map((d) => d.date + '=' + d.count)].join('/'))
  const year = stats(days)
  const land = makeLand(identity, year.quiet)
  const { sites, extras, gate } = settlements(land, year, chapters(days), identity)
  return populate({
    version: VERSION,
    theme,
    login: login.toLowerCase(),
    stats: year,
    mirrored: random(identity).next() < 0.5,
    seed,
    region: identity,
    land,
    sites,
    props: [...sites, ...extras],
    fields: farmland(land, year, identity),
    paths: trails(land, sites, gate, year, identity),
  })
}
