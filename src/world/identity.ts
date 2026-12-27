import { random } from './random'
import type { Region } from './regions'

const roots = [
  'Alder',
  'Amber',
  'Apple',
  'Ash',
  'Aspen',
  'Aster',
  'Briar',
  'Berry',
  'Birch',
  'Bloom',
  'Blue',
  'Bracken',
  'Bramble',
  'Bright',
  'Cedar',
  'Cherry',
  'Clover',
  'Copper',
  'Dawn',
  'Dew',
  'Elder',
  'Elm',
  'Ember',
  'Fern',
  'Finch',
  'Fox',
  'Gold',
  'Hare',
  'Hazel',
  'Heather',
  'Holly',
  'Honey',
  'Ivy',
  'Juniper',
  'Lark',
  'Linden',
  'Maple',
  'Mist',
  'Moon',
  'Moss',
  'Oak',
  'Olive',
  'Pear',
  'Pine',
  'Plum',
  'Poppy',
  'Rain',
  'Raven',
  'Reed',
  'Robin',
  'Rose',
  'Rowan',
  'Silver',
  'Snow',
  'Sparrow',
  'Star',
  'Summer',
  'Sun',
  'Thistle',
  'Thorn',
  'Wheat',
  'Willow',
  'Wind',
  'Wren',
]

const endings: Record<Region, string[]> = {
  river: ['brook', 'ford', 'bridge', 'water', 'wick', 'bank', 'bend', 'mill'],
  town: ['stead', 'wick', 'bury', 'gate', 'fair', 'grove', 'ton', 'cross'],
  forest: ['wood', 'glade', 'hollow', 'dale', 'grove', 'vale', 'glen', 'bower'],
  lake: ['mere', 'shore', 'water', 'rest', 'haven', 'bank', 'bay', 'port'],
  islands: ['reach', 'crest', 'haven', 'fall', 'rise', 'port', 'drift', 'wing'],
  mountain: ['watch', 'ridge', 'peak', 'hold', 'wall', 'spire', 'stone', 'fell'],
}

// Five-bit rows fit the same tiny embroidered badge on a pennant and a shield.
export const emblems = {
  crown: [17, 21, 31, 14, 31],
  star: [4, 14, 31, 14, 4],
  moon: [14, 24, 24, 24, 14],
  oak: [4, 14, 31, 4, 14],
  heart: [10, 31, 31, 14, 4],
  sun: [21, 14, 27, 14, 21],
  peaks: [0, 10, 21, 17, 31],
  anchor: [4, 14, 4, 21, 14],
  bloom: [4, 21, 10, 21, 4],
  diamond: [4, 10, 17, 10, 4],
  wings: [17, 27, 31, 14, 4],
  tower: [21, 31, 14, 10, 27],
}

const silks = [
  ['#a5243a', '#fc4839'],
  ['#93234f', '#eb3968'],
  ['#8e3b20', '#f77329'],
  ['#233f91', '#358dee'],
  ['#633395', '#b659d1'],
  ['#185c66', '#14b6ac'],
  ['#792566', '#e75ba0'],
  ['#1c694f', '#31ad63'],
  ['#af581d', '#ffae27'],
]

export interface Identity {
  name: string
  emblem: keyof typeof emblems
  dyes: string[]
}

/** The place name and heraldry belong to the handle, even as the calendar rolls over. */
export function identity(region: number, kind: Region): Identity {
  const rng = random(region + 293)
  const first = rng.pick(roots),
    last = rng.pick(endings[kind])
  const name = first.endsWith(last[0])
    ? first + ' ' + last[0].toUpperCase() + last.slice(1)
    : first + last
  const emblem = rng.pick(Object.keys(emblems) as (keyof typeof emblems)[])
  return { name, emblem, dyes: [...rng.pick(silks)] }
}
