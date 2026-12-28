import { localTrades } from '../world/biomes'
import { title, rewardName } from './naming'
import { skylinePlan } from '../world/skyline'
import type { World } from '../world/model'
import { skylines } from '../world/personal'
import type { Theme } from '../world/themes'
export { title } from './naming'
import type { Moment } from '../world/evolution'
import { units, type Metric } from '../world/progression'
import type { Chapter } from '../data/calendar'

/** The chapter belongs to the plot. Its label describes what's on it today. */
export function landmark(world: World, site: World['sites'][number]) {
  const choice = site === world.sites[0] ? skylinePlan(world)?.choice : undefined
  if (choice === 'belfry') return { name: skylines.belfry, icon: 'clockHall' } as const
  if (choice === 'orrery') return { name: skylines.orrery, icon: 'observatory' } as const
  if (choice === 'canopy') return { name: skylines.canopy, icon: 'worldTree' } as const
  if (choice === 'cathedral') return { name: 'Sun cathedral', icon: 'keep' } as const
  const trade = localTrades(world.biome).findLast(
    ({ at, plot }) => plot === site.kind && world.progress.scores.growth >= at,
  )
  return { name: trade?.name ?? title(site.kind, world.theme), icon: site.kind }
}

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})
const withYear = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})
export const fullDate = (date: string) => withYear.format(new Date(date))

export function span({ days }: Pick<Chapter, 'days'>) {
  const start = days[0].date
  const end = days.at(-1)!.date
  const startYear = start.slice(0, 4)
  const endYear = end.slice(0, 4)
  const from = dateFormat.format(new Date(start)) + (startYear === endYear ? '' : ', ' + startYear)
  return from + ' – ' + dateFormat.format(new Date(end)) + ', ' + endYear
}

/** Give each cell half the two-pixel gap on either side, including at the ends. */
export function dayAt(x: number, width: number, length: number) {
  const index = Math.floor(((x + 1) * length) / (width + 2))
  return Math.min(length - 1, Math.max(0, index))
}

export const countLabel = (n: number, word = 'contribution') =>
  n.toLocaleString('en-US') + ' ' + word + (n === 1 ? '' : 's')

export const requirement = ([key, n]: readonly [Metric, number]) =>
  n.toLocaleString('en-US') +
  (key === 'best' ? '-' : ' ') +
  (key === 'active' && n === 1 ? 'active day' : units[key])

export function spotlight({ highlight }: Moment, theme: Theme = 'meadow') {
  if (!highlight) return ''
  return highlight === 'scaffold' ? title('scaffold', theme) : rewardName(highlight, theme)
}
