import type { Day } from '../data/calendar'
import { weekdays } from './titles'

export interface Wonder {
  id: 'sanctum' | 'cathedral' | 'hollow'
  name: string
  reason: string
  date: string
}

/** Only observed runs count. A missing month can't earn a return or
 * prove that the rest of a week was quiet. Keep the first date forever. */
export function wonders(history: Day[]) {
  const found = new Map<Wonder['id'], Wonder>()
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
