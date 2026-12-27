import type { Sprite } from '../art/atlas'
import type { Chapter } from '../data/calendar'

const names: Record<Sprite, string> = {
  keep: 'Hilltop castle',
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
  thatch: 'Honey cottage',
  cabin: 'Log cabin',
  ruins: 'Old stone ruins',
  treehouse: 'Oak treehouse',
  observatory: 'Observatory',
  tent: 'Campsite',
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
export const span = (c: Chapter) =>
  dateFormat.format(new Date(c.days[0].date)) +
  ' – ' +
  dateFormat.format(new Date(c.days.at(-1)!.date)) +
  ', ' +
  c.days.at(-1)!.date.slice(0, 4)
export const countLabel = (n: number, word = 'contribution') =>
  n.toLocaleString('en-US') + ' ' + word + (n === 1 ? '' : 's')
