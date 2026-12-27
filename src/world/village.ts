import { frames } from '../art/atlas'
import type { Chapter } from '../data/calendar'
import type { Progress } from './progression'
import { approaches } from './islets'
import { landmarks } from './landmarks'
import { parcels } from './lots'
import type { Point, Prop, World } from './model'
import { millDoor, routes } from './routes'
import type { Terrain } from './terrain'

export function settle(land: Terrain, year: Progress, spans: Chapter[], seed: number) {
  const paths = routes(land, seed, year.scores)
  paths.push(...approaches(land, paths))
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
  const plots = parcels(land, paths, seed, [...sites.filter(Boolean), ...ridges])
  const remaining = choices
    .map(({ kind }, rank) => ({ kind, rank }))
    .filter(({ rank }) => !sites[rank])
    .sort((a, b) => frames[b.kind][3] - frames[a.kind][3] || frames[b.kind][2] - frames[a.kind][2])
  for (const { kind, rank } of remaining) assign(rank, plots.place(kind, rank))
  return {
    fields: undefined,
    sites,
    props: [...ridges, ...sites],
    paths: paths.concat(plots.spurs),
  }
}
