import type { Sprite } from './atlas'
import type { Theme } from '../world/themes'

// Position of the opening in the sheet, relative to the unmirrored
// ground anchor. Zero-width entries have an open yard instead of steps.
type Foundation = 'stone' | 'house' | 'timber' | 'square' | 'soil' | 'roots'
type Entry = readonly [Foundation, number, number, number, number]

// prettier-ignore
const doors: Partial<Record<Sprite, Entry>> = {
  //            base, half-width, Meadow, Sakura, Neon
  keep:         ['stone',  5,  -6, -8, -9],
  scaffold:     ['stone',  5, -10, -5, -6],
  hall:         ['stone',  6,   0, -8, -9],
  chapel:       ['stone',  5, -10, -3, -7],
  observatory:  ['stone',  4,  -5, -6, -6],
  tower:        ['stone',  3,  -5,  4, -4],
  mill:         ['stone',  4,  -2, -3, -6],
  lighthouse:   ['stone',  4,  -2, -5, -4],
  library:      ['stone',  4,  -6, -6, -9],
  clockHall:    ['stone',  4,  -6, -3, -4],
  watermill:    ['timber', 4,   1, -8, -6],
  harbor:       ['timber', 4,  -8, -6, -6],
  forge:        ['stone',  5,  -9, -5, -9],
  inn:          ['house',  4,   0, -4, -6],
  barn:         ['timber', 5,  -6, -6, -6],
  gables:       ['house',  4,   0, -4, -6],
  bakery:       ['house',  4,   1, -7, -3],
  cottage:      ['house',  3,  -7, -2, -6],
  cabin:        ['house',  3,  -5, -1, -6],
  homestead:    ['house',  3,   6, -4, -2],
  thatch:       ['house',  3,  -4, -1, -6],
  smithy:       ['timber', 4,  -3, -4, -6],
  tent:         ['soil',   0,  -3, -3, -3],
  camp:         ['soil',   0,  -5, -5, -6],
  market:       ['soil',   0,   0,  0,  0],
  wagon:        ['soil',   0,   0,  0,  0],
  well:         ['square', 0,   0,  0,  0],
  fountain:     ['square', 0,   0,  0,  0],
  ruins:        ['roots',  0,   0,  0,  0],
  treehouse:    ['roots',  0,  -2,  9,  0],
  worldTree:    ['roots',  0,   0,  0,  0],
}

export function entrance(kind: Sprite, theme: Theme) {
  const spec = doors[kind]
  if (!spec) return
  const [base, half, meadow, sakura, neon] = spec
  return { base, half, dx: theme === 'meadow' ? meadow : theme === 'sakura' ? sakura : neon }
}
