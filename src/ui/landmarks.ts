import type { Moment } from '../world/evolution'
import { findReward, units, type Metric } from '../world/progression'
import type { Sprite } from '../art/atlas'
import type { Chapter } from '../data/calendar'

const names: Record<Sprite, string> = {
  citadel: 'Imperial citadel',
  forge: 'Grand forge',
  worldTree: 'Ancient world tree',
  airship: 'Royal airship',
  camp: 'Campsite',
  scaffold: 'Castle under construction',
  dragon: 'Sky dragon',
  harbor: 'Fortified harbor',
  keep: 'Hilltop castle',
  palaceOak: 'Royal oak',
  clockHall: 'Merchant clock hall',
  lighthouse: 'Lighthouse',
  skyPalace: 'Sky palace',
  tower: 'Watchtower',
  chapel: 'Bell chapel',
  hall: 'Guild hall',
  mill: 'Windmill',
  inn: 'Wayside inn',
  bakery: 'Village bakery',
  barn: 'Hay barn',
  homestead: 'Homestead',
  smithy: 'Blacksmith',
  market: 'Market stall',
  well: 'Wishing well',
  cottage: 'Rose cottage',
  gables: 'Ivy cottage',
  watermill: 'Watermill',
  thatch: 'Honey cottage',
  cabin: 'Log cabin',
  ruins: 'Old stone ruins',
  treehouse: 'Oak treehouse',
  observatory: 'Observatory',
  tent: 'Traveler’s tent',
  fountain: 'Village fountain',
  wagon: 'Merchant cart',
  oak: 'Meadow oak',
  fir: 'Silver fir',
  spruce: 'Blue spruce',
  apple: 'Apple tree',
  poplar: 'Poplar',
  blossom: 'Blossom tree',
  ancient: 'Ancient oak',
  crag: 'Crag',
  peak: 'Mountain',
  sapling: 'Sapling',
  pine: 'Pine',
  boulder: 'Boulder',
  bush: 'Flowering shrub',
  shrub: 'Shrub',
  rock: 'Rock',
}
export const title = (kind: Sprite) => names[kind]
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
  (key === 'total' && n === 1 ? 'contribution' : units[key])

export function spotlight({ highlight }: Moment) {
  if (!highlight) return ''
  return highlight === 'scaffold' ? 'Castle under construction' : findReward(highlight).name
}
