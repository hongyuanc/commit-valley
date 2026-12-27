import type { Sprite } from '../art/atlas'
import type { Chapter, Stats } from '../data/calendar'
import type { Region } from './regions'
import { random } from './random'

export const capitalsByRegion: Record<Region, Sprite> = {
  river: 'keep',
  mountain: 'keep',
  town: 'clockHall',
  lake: 'lighthouse',
  islands: 'skyPalace',
  forest: 'palaceOak',
}
function seat(region: Region, year: Stats): Sprite {
  if (!year.total) return 'ruins'
  if (year.active < 14 && year.total < 80) return 'treehouse'
  if (year.peak >= 35 && year.active < 100) return 'observatory'
  if (year.total >= 1000 && year.active >= 110) return capitalsByRegion[region]
  if (year.total >= 350 || year.best >= 12) return 'hall'
  return 'chapel'
}

const homes = ['cottage', 'gables', 'homestead', 'cabin', 'thatch'] as const
const trees = ['blossom', 'ancient', 'spruce', 'apple', 'oak'] as const

// Local trades occupy the best sites after the seat. A quiet year can
// still tell you something about the people who once lived here.
const trades: Record<Region, Sprite[]> = {
  river: ['watermill', 'mill', 'barn', 'tower'],
  forest: ['treehouse', 'cabin', 'ruins', 'barn'],
  mountain: ['tower', 'mill', 'smithy', 'tower'],
  lake: ['inn', 'mill', 'cabin', 'market'],
  islands: ['mill', 'cabin', 'tower', 'market'],
  town: ['fountain', 'market', 'inn', 'wagon'],
}

/** Annual activity determines the skyline. Within the settlement, choose
 * trades from each period's busiest day, longest run and total activity. */
export function landmarks(region: Region, year: Stats, spans: Chapter[], seed: number) {
  const rng = random(seed + 47)
  const used = new Set<Sprite>()
  function variety(pool: readonly Sprite[]) {
    const fresh = pool.filter((kind) => !used.has(kind))
    return rng.pick(fresh.length ? fresh : pool)
  }
  function choose(rank: number, chapter: Chapter): Sprite {
    if (!rank) return seat(region, year)
    if (region === 'town' && rank === 1) return year.total >= 350 ? 'fountain' : 'well'
    if (rank === 1 && region === 'river') return year.total >= 40 ? 'watermill' : 'ancient'
    if (rank === 1 && !year.total) return 'treehouse'
    if (rank === 1 && year.total < 100) return 'cabin'
    if (rank === 2 && year.total > 0 && year.total < 40) return 'tent'
    if (rank <= 4 && year.total >= 100 && (rank <= 2 || chapter.total > 10)) {
      const kind = trades[region][rank - 1]
      if (kind === 'tower' && year.best < 12) return used.has('ruins') ? 'cottage' : 'ruins'
      return kind
    }
    if (!chapter.total) return variety(trees)
    if (chapter.total < 7) return variety(['apple', 'tent', 'blossom', 'ancient'])
    if (chapter.total < 22)
      return variety(['tent', 'market', 'apple', 'thatch', 'cabin', 'cottage'])
    if (chapter.total < 54) return variety(homes)
    const pool: Sprite[] = ['bakery', 'barn', 'market', 'inn', 'cottage', 'well']
    if (chapter.peak >= 14) pool.unshift('smithy', 'wagon')
    if (chapter.best >= 7) pool.unshift('hall', 'chapel')
    if (year.total >= 700 && !used.has('fountain')) pool.push('fountain')
    if (region === 'forest') pool.push('ancient', 'blossom', 'cabin')
    if (region === 'town') pool.push('market', 'homestead')
    return variety(pool.some((k) => !used.has(k)) ? pool : homes)
  }
  return spans
    .toSorted((a, b) => b.total - a.total || b.active - a.active)
    .map((chapter, rank) => {
      const kind = choose(rank, chapter)
      used.add(kind)
      return { kind, chapter }
    })
}
