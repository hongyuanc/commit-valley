import type { Day } from '../data/calendar'
import type { Progress } from './progression'
import type { Region } from './regions'

/** The first market fixes the plan of the village. A later season can fill in
 * the streets without rerouting rivers every time the calendar rolls over.
 * Only count breaks we actually observed, never gaps in an imported record. */
export function settlement(history: Day[], { earned }: Progress) {
  const founded = earned.market
  if (!founded) return
  const weekdays = Array<number>(7).fill(0)
  let active = 0,
    longest = 0,
    run = 0,
    streak = 0,
    quiet = 0,
    span = 0
  let previous: number | undefined
  for (const { date, count } of history) {
    const day = Date.parse(date) / 86400000
    if (previous !== undefined && day !== previous + 1) {
      quiet = 0
      streak = 0
    }
    previous = day
    if (count) {
      active++
      weekdays[(day + 4) % 7]++
      run = Math.max(run, ++streak)
      longest = Math.max(longest, quiet)
      span += quiet + 1
      quiet = 0
    } else {
      if (active) quiet++
      streak = 0
    }
    if (date === founded) break
  }
  const weekends = weekdays[0] + weekdays[6]
  const busiest = Math.max(...weekdays)
  function layout(): Region {
    if (weekends * 5 >= active * 3) return 'forest'
    if (busiest * 4 >= active * 3) return 'islands'
    if (run >= 3 && longest >= 14) return 'mountain'
    if (active * 5 >= span * 4) return 'town'
    if (active * 3 < span) return 'lake'
    return 'river'
  }
  return {
    founded,
    kind: layout(),
    active,
    span,
    run,
    longest,
    weekends,
    busiest,
    weekday: weekdays.indexOf(busiest),
  }
}
