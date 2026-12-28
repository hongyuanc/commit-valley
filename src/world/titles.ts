import type { World } from './model'
import type { Reward } from './progression'
import type { Region } from './regions'

export const weekdays = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]
const regional: Record<Region, string> = {
  forest: 'The Grovekeeper',
  town: 'The Guildmaster',
  islands: 'The Navigator',
  river: 'The Riverwarden',
  mountain: 'The Mountaineer',
  lake: 'The Lighthouse Keeper',
}

export interface Distinction {
  name: string
  date: string
  reward?: Reward
  reason?: string
}

/** Names are independent of the skin. Always store the first day a title
 * was possible. Silence before a first contribution carries no rank. */
export function titles({ progress: { earned }, history, settlement }: World) {
  const result: Distinction[] = []
  function add(reward: Reward, name: string) {
    const date = earned[reward]
    if (date) result.push({ name, date, reward })
  }
  add('ancient', 'Keeper of Ages')
  add('airship', 'The Skyfarer')
  const favorHabit = settlement?.kind === 'forest' || settlement?.kind === 'islands'
  if (!favorHabit) add('dragon', 'The Dragonkeeper')
  const week = Array<number>(7).fill(0)
  let weekends = 0,
    regular = false
  for (const { date, count } of history) {
    if (!count) continue
    const day = new Date(date).getUTCDay()
    if ((day === 0 || day === 6) && ++weekends === 24)
      result.push({ name: 'Weekend Warden', date, reason: '24 active weekend days' })
    if (++week[day] === 26 && !regular) {
      regular = true
      result.push({
        name: 'The ' + weekdays[day] + ' Regular',
        date,
        reason: '26 active ' + weekdays[day] + 's',
      })
    }
  }
  if (favorHabit) add('dragon', 'The Dragonkeeper')
  add('library', 'The Archivist')
  add('castle', 'Keeper of the Keys')
  if (settlement)
    result.push({
      name: regional[settlement.kind],
      date: settlement.founded,
      reason: 'Village layout established at 300 growth points',
    })
  add('stone', 'The Stonemason')
  add('mill', 'The Millwright')
  add('bridge', 'The Bridgewright')
  add('cottage', 'The Homesteader')
  add('camp', 'The Trailblazer')
  return result
}
