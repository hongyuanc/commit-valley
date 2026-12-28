import type { Sprite } from '../art/atlas'
import type { Region } from './regions'
import { findReward, type Progress, type Reward, type Scores } from './progression'
import { random } from './random'

export const regional: Partial<Record<Region, Sprite>> = {
  town: 'clockHall',
  lake: 'lighthouse',
  islands: 'inn',
  forest: 'treehouse',
}
const extra: Record<Region, Sprite> = {
  lake: 'inn',
  forest: 'gables',
  town: 'bakery',
  islands: 'thatch',
  river: 'barn',
  mountain: 'homestead',
}
const trees = ['blossom', 'ancient', 'spruce', 'apple', 'oak'] as const

export function castleWork(scores: Scores) {
  const { needs } = findReward('castle')
  return (
    needs.every(([key, value]) => scores[key] >= 0.8 * value) &&
    needs.some(([key, value]) => scores[key] < value)
  )
}

// Plan the same residential plots before any of their tenants arrive.
export function residences(kind: Region, seed: number) {
  const homes = (['homestead', 'gables', 'thatch'] as const).filter((s) => s !== extra[kind])
  return [extra[kind], random(seed + 47).pick(homes)] as const
}

export function landmarks(
  kind: Region,
  { scores, earned, stage: { level } }: Progress,
  seed: number,
) {
  const civic = regional[kind]
  const list: { kind: Sprite; reward?: Reward }[] = []
  function add(kind: Sprite, reward?: Reward) {
    list.push({ kind, reward })
  }
  if (earned.castle) add('keep', 'castle')
  else if (castleWork(scores)) add('scaffold')
  else add(civic ?? 'chapel')

  if (kind === 'river' && level >= 4) add('watermill')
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
  add('cabin')
  if (scores.years >= 3) add('ruins')
  if (civic && list[0].kind !== civic) add(civic)
  if (kind === 'town' && level >= 4) add('wagon')
  const [first, second] = residences(kind, seed)
  if (scores.active >= 20) add(first)
  if (scores.active >= 80) add(second)
  const target = level === 3 ? 7 + Math.min(3, Math.floor(scores.active / 31)) : 13
  const rng = random(seed + 48)
  const grove: Sprite[] = [...trees]
  while (list.length < target) {
    if (!grove.length) grove.push(...trees)
    add(grove.splice(rng.int(0, grove.length - 1), 1)[0])
  }
  return list
}
