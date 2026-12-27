import type { Sprite } from '../art/atlas'
import type { Chapter } from '../data/calendar'
import type { Region } from './regions'
import type { Progress, Reward } from './progression'
import { random } from './random'

export const regional: Partial<Record<Region, Sprite>> = {
  town: 'clockHall',
  lake: 'lighthouse',
  islands: 'skyPalace',
  forest: 'palaceOak',
}
const homes = ['homestead', 'gables', 'cabin', 'thatch', 'inn', 'bakery'] as const
const trees = ['blossom', 'ancient', 'spruce', 'apple', 'oak'] as const

export function castleWork(total: number, active: number) {
  return total >= 800 && active >= 80 && (total < 1000 || active < 100) && total < 5000
}

/** Earned trades take precedence over extra cottages and woodland. The
 * forge and citadel are upgrades. A missing streak leaves the tower locked. */
export function landmarks(kind: Region, progress: Progress, spans: Chapter[], seed: number) {
  const rng = random(seed + 47)
  const {
    scores,
    earned,
    stage: { level },
  } = progress
  const civic = level >= 4 ? regional[kind] : undefined
  const list: { kind: Sprite; reward?: Reward; chapter: Chapter }[] = []
  const ranked = spans.toSorted((a, b) => b.total - a.total || b.active - a.active)
  const used = new Set<Sprite>()
  function add(kind: Sprite, reward?: Reward) {
    if (used.has(kind)) return
    list.push({ kind, reward, chapter: ranked[list.length] })
    used.add(kind)
  }
  if (earned.citadel) add('citadel', 'citadel')
  else if (earned.castle) add('keep', 'castle')
  else if (castleWork(scores.total, scores.active)) add('scaffold')
  else if (civic) add(civic)
  else if (earned.observatory) add('observatory', 'observatory')
  else if (earned.forge) add('forge', 'forge')
  else if (earned.district) add('hall', 'district')
  else add(level === 3 ? 'cottage' : 'chapel', level === 3 ? 'cottage' : undefined)

  if (kind === 'river' && level >= 4) add('watermill')
  if (kind === 'town' && level >= 4) {
    add('fountain', 'fountain')
    add('market', 'market')
    add('wagon')
  }
  if (civic) add(civic)
  if (earned.observatory) add('observatory', 'observatory')
  if (earned.ancient) add('worldTree', 'ancient')
  if (earned.mill) add('mill', 'mill')
  if (earned.tower) add('tower', 'tower')
  if (earned.forge) add('forge', 'forge')
  else if (earned.smithy) add('smithy', 'smithy')
  if (earned.district) add('hall', 'district')
  if (earned.fountain) add('fountain', 'fountain')
  if (earned.market) add('market', 'market')
  add('cottage', 'cottage')
  const size =
    level === 3 ? Math.max(list.length, 7 + Math.min(3, Math.floor(scores.active / 31))) : 13
  const extra: Record<Region, Sprite> = {
    lake: 'inn',
    forest: 'treehouse',
    town: 'bakery',
    islands: 'cabin',
    river: 'barn',
    mountain: 'chapel',
  }
  if (list.length < size && scores.active >= 20) add(extra[kind])
  const density = Math.min(
    13,
    4 + Math.floor(scores.active / 20) + Math.min(3, Math.floor(scores.months / 4)),
  )
  while (list.length < size) {
    const pool = list.length < density ? homes : trees
    const fresh = pool.filter((sprite) => !used.has(sprite))
    const kind = rng.pick(fresh.length ? fresh : pool)
    used.add(kind)
    list.push({ kind, chapter: ranked[list.length] })
  }
  return list
}
