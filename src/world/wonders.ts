import type { Day } from '../data/calendar'
import { progression } from './progression'
import { weekdays } from './titles'

export interface Wonder {
  id: 'sanctum' | 'cathedral' | 'hollow' | 'beacon' | 'skyport' | 'elder'
  name: string
  reason: string
  date: string
}

/** Only observed runs count. A missing month can't earn a return or
 * prove that the rest of a week was quiet. Keep the first date forever. */
export function wonders(history: Day[], { earned } = progression(history)) {
  const found = new Map<Wonder['id'], Wonder>()
  let total = 0,
    active = 0
  let previous = -Infinity,
    idle = 0,
    run = 0,
    weekly = 0,
    returns = 0
  for (const { date, count } of history) {
    const day = Date.parse(date) / 86400000
    if (day !== previous + 1) idle = run = weekly = 0
    previous = day
    if (!count) {
      idle++
      run = 0
      continue
    }
    // These discoveries reward volume over time without changing the
    // growth curve or granting a whole archipelago for one big import.
    total += count
    active++
    if (total >= 1000 && active >= 80 && !found.has('beacon'))
      found.set('beacon', {
        id: 'beacon',
        name: 'Beacon Isle',
        date,
        reason: '1,000 contributions and 80 active days',
      })
    if (total >= 3000 && active >= 180 && !found.has('skyport'))
      found.set('skyport', {
        id: 'skyport',
        name: 'Skyport',
        date,
        reason: '3,000 contributions and 180 active days',
      })
    if (total >= 5000 && earned.dragon && date >= earned.dragon && !found.has('elder'))
      found.set('elder', {
        id: 'elder',
        name: 'Elder dragon',
        date,
        reason: '5,000 contributions and 40 active weeks in a 52-week span',
      })
    if (weekly && idle >= 14 && ++returns === 3)
      found.set('hollow', {
        id: 'hollow',
        name: 'The lantern caverns',
        date,
        reason: 'Three returns after at least 14 quiet days each',
      })
    weekly = idle === 6 ? weekly + 1 : 1
    idle = 0
    if (weekly === 12 && !found.has('sanctum'))
      found.set('sanctum', {
        id: 'sanctum',
        name: 'Sky observatory',
        date,
        reason: '12 active ' + weekdays[(day + 4) % 7] + 's in a row with no activity in between',
      })
    if (++run === 60 && !found.has('cathedral'))
      found.set('cathedral', {
        id: 'cathedral',
        name: 'Sun cathedral',
        date,
        reason: '60 active days in a row',
      })
  }
  return [...found.values()]
}
