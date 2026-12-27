import { frames, type Sprite } from '../art/atlas'
import type { Chapter } from '../data/calendar'
import type { Progress } from './progression'
import { approaches } from './islets'
import { landmarks, regional } from './landmarks'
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
  if (land.river && !land.young) assign(1, millDoor(land.river))
  if (land.square) {
    const [x, y] = land.square
    assign(1, [x, y + 2])
    if (choices[2].kind === 'market') assign(2, [x - 34, y - 5])
    if (choices[3].kind === 'wagon') assign(3, [x + 34, y - 5])
  }
  const skyline = sites
    .filter(Boolean)
    .map((s, i): Prop => (i ? s : { ...s, kind: land.young ? 'observatory' : 'citadel' }))
  const plots = parcels(land, paths, seed, [...skyline, ...ridges])
  // Survey before placing filler houses or trees. Keep room for the
  // regional landmark to move off the hill when the castle is built,
  // and for the blacksmith to expand into the larger forge.
  const civic = land.young ? undefined : regional[land.kind]
  const plan: (Sprite | undefined)[] = [
    'cottage',
    'market',
    'fountain',
    'forge',
    civic,
    'mill',
    'tower',
    'hall',
    'observatory',
    'worldTree',
  ]
  const waiting = choices.map(({ kind }, rank) => ({ kind, rank })).filter((s) => !sites[s.rank])
  if (civic && sites[0].kind === civic) waiting.push({ kind: civic, rank: -1 })
  const remaining = waiting
    .map(({ kind, rank }) => {
      const footprint = kind === 'smithy' ? 'forge' : kind
      const index = plan.indexOf(footprint)
      return { kind: footprint, rank, order: index === -1 ? plan.length : index }
    })
    .sort(
      (a, b) =>
        a.order - b.order ||
        frames[b.kind][3] - frames[a.kind][3] ||
        frames[b.kind][2] - frames[a.kind][2],
    )
  for (const { kind, rank, order } of remaining) {
    const at = plots.place(kind, order === plan.length ? rank + 20 : order, rank < 0)
    if (rank >= 0) assign(rank, at)
  }
  return {
    fields: undefined,
    sites,
    props: [...ridges, ...sites],
    paths: paths.concat(docks, plots.spurs),
  }
}
