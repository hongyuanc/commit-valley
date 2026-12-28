import { frames, type Sprite } from '../art/atlas'
import type { Chapter } from '../data/calendar'
import type { Progress } from './progression'
import { approaches, futureLandings } from './islets'
import { landmarks, regional } from './landmarks'
import { hash } from './random'
import { parcels } from './lots'
import type { Point, Prop, World } from './model'
import { millDoor, routes } from './routes'
import type { Terrain } from './terrain'

export function settle(land: Terrain, year: Progress, spans: Chapter[], seed: number) {
  const paths = routes(land, seed, year.scores)
  const docks = approaches(land, paths)
  const choices = landmarks(land.kind, year, spans, seed)
  const sites: World['sites'] = []
  const ridges: Prop[] = land.peaks.map((at, i) => ({
    kind: i === 0 || i === 2 || (land.kind === 'mountain' && i === 1) ? 'peak' : 'crag',
    at,
    flip: i % 2 === 1,
  }))
  function assign(rank: number, at: Point) {
    sites[rank] = { ...choices[rank], at }
  }
  assign(0, land.seat)
  if (land.river && !land.young) assign(1, millDoor(land))
  if (land.square) {
    const [x, y] = land.square
    assign(1, [x, y + 2])
    if (choices[2].kind === 'market') assign(2, [x - 34, y - 5])
    if (choices[3].kind === 'wagon') assign(3, [x + 34, y - 5])
  }
  const skyline = sites
    .filter(Boolean)
    .map((s, i): Prop => (i ? s : { ...s, kind: land.young ? 'observatory' : 'keep' }))
  // Survey along the permanent streets. Adding a side lane, paving it
  // or opening a harbor cannot change an existing building's address.
  const survey = { ...land, landings: futureLandings(land) }
  const plots = parcels(survey, routes(land, seed, { active: 0 }), seed, [...skyline, ...ridges])
  const waiting = choices
    .map(({ kind }, rank) => ({ kind: kind === 'smithy' ? ('forge' as const) : kind, rank }))
    .filter(({ rank }) => !sites[rank])

  // Lay out the market and mill first, then the guild quarter. Leave
  // space for upgrades even if another trade arrives first this year.
  const plan: (Sprite | undefined)[] = [
    'market',
    'fountain',
    'cottage',
    'mill',
    'forge',
    'hall',
    'tower',
    regional[land.kind],
    'observatory',
  ]
  for (const [order, kind] of plan.entries()) {
    if (!kind || (land.square && (kind === 'market' || kind === 'fountain'))) continue
    const index = waiting.findIndex((entry) => entry.kind === kind)
    if (index < 0 && land.young) continue
    const at = plots.place(kind, order, index < 0)
    if (index >= 0) assign(waiting.splice(index, 1)[0].rank, at)
  }
  waiting.sort(
    (a, b) => frames[b.kind][3] - frames[a.kind][3] || frames[b.kind][2] - frames[a.kind][2],
  )
  for (const { kind, rank } of waiting) assign(rank, plots.place(kind, hash(kind)))
  return {
    fields: undefined,
    sites,
    props: [...ridges, ...sites],
    paths: paths.concat(docks, plots.spurs),
  }
}
