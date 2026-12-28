import type { Sprite } from '../art/atlas'
import type { Chapter } from '../data/calendar'
import type { Progress } from './progression'
import { approaches, futureLandings } from './islets'
import { landmarks, regional, residences } from './landmarks'
import { hash } from './random'
import { parcels } from './lots'
import type { Point, Prop, World } from './model'
import { millDoor, pavedWidthAt, routes } from './routes'
import type { Terrain } from './terrain'
import { foundingPlots } from './founding'
import { farms } from './crops'
import { neighbors } from './neighbors'
import { roads } from './roads'

/** Everything above ground is optional until earned. The survey is a
 * function of the terrain and handle alone, even in a one-day replay. */
function survey(land: Terrain, seed: number, ridges: Prop[]) {
  const { buildings, wheat, greens } = foundingPlots(seed)
  const addresses: Partial<Record<Sprite, Point>> = { ...buildings }
  if (land.river) addresses.watermill = millDoor(land)
  if (land.square) {
    const [x, y] = land.square
    addresses.fountain = [x, y + 2]
    addresses.market = [x + 34, y - 5]
    addresses.wagon = [x - 34, y - 5]
  }
  const props: Prop[] = [...ridges, { kind: 'keep', at: land.seat }]
  for (const [kind, at] of Object.entries(addresses)) props.push({ kind: kind as Sprite, at })
  const reserved = { ...land, landings: futureLandings(land) }
  const main = routes(land, seed, { active: 0 })
  const plots = parcels(reserved, main, seed, props)
  plots.reserve([wheat, greens])
  const plan = [
    'market',
    'fountain',
    'forge',
    'hall',
    regional[land.kind],
    'observatory',
    ...residences(land.kind, seed),
  ] as const
  for (const kind of plan) {
    if (!kind || addresses[kind]) continue
    const at = plots.place(kind, hash(kind))
    addresses[kind] = at
    props.push({ kind, at })
  }
  addresses.smithy = addresses.forge
  // A wharf can connect to a different street once the side lanes open.
  // Keep both walks free, even while the wharf is still a grove.
  const streets = routes(land, seed, { active: pavedWidthAt })
  const grid = roads({
    paths: [
      ...streets.filter((street) => !street.crossing),
      ...approaches(reserved, main),
      ...approaches(reserved, streets),
      ...plots.spurs,
    ],
  })
  const fields = farms(reserved, grid, props, wheat, greens, seed)
  const yards = neighbors(reserved, seed, props, fields, grid)
  plots.reserve(fields.slice(2), yards)
  return { addresses, fields, yards, plots }
}

export function settle(land: Terrain, year: Progress, spans: Chapter[], seed: number) {
  const ridges: Prop[] = land.peaks.map((at, i) => ({
    kind: i === 0 || i === 2 || (land.kind === 'mountain' && i === 1) ? 'peak' : 'crag',
    at,
    flip: i % 2 === 1,
  }))
  const { addresses, fields, yards, plots } = survey(land, seed, ridges)
  const paths = routes(land, seed, year.scores)
  paths.push(...approaches(land, paths))
  const choices = landmarks(land.kind, year, seed)
  const ranked = spans.toSorted((a, b) => b.active - a.active || b.total - a.total)
  const sites: World['sites'] = []
  const props: Prop[] = [...ridges]
  for (const [rank, choice] of choices.entries()) {
    const { kind } = choice
    const at = rank === 0 ? land.seat : (addresses[kind] ?? plots.place(kind, hash(kind)))
    const prop = { ...choice, at }
    // A new chapter can take priority without evicting a resident.
    if (rank < ranked.length) {
      const site = { ...prop, chapter: ranked[rank] }
      sites.push(site)
      props.push(site)
    } else props.push(prop)
  }
  const occupied = new Set(props.map((p) => p.at))
  for (const lane of plots.spurs) if (occupied.has(lane.points[0])) paths.push(lane)
  const { earned, scores, stage } = year
  let houses = 0
  return {
    fields: fields.filter(({ crop }, i) => {
      if (crop === 'greens') return earned.garden
      if (crop === 'pumpkins') return earned.orchard
      return i === 0 ? earned.wheat : scores.weeks >= 20
    }),
    neighbors: yards.filter(({ kind }) => {
      if (kind === 'hay') return earned.mill
      if (kind === 'timber') return earned.smithy
      if (kind === 'house') return ++houses <= 2 * (stage.level - 2)
      return true
    }),
    sites,
    props,
    paths,
  }
}
