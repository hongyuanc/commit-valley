import { calendar, shiftDay, YEAR } from './calendar'
import { hash, random } from '../world/random'

export const examples = [
  { id: 'new', name: 'Newcomer', description: 'First week on GitHub', icon: 'treehouse' },
  { id: 'casual', name: 'Casual coder', description: 'Weekends and side projects', icon: 'thatch' },
  { id: 'steady', name: 'Steady builder', description: 'A year of regular activity', icon: 'inn' },
  {
    id: 'busy',
    name: 'Power coder',
    description: 'Daily work and long streaks',
    icon: 'keep',
  },
  {
    id: 'bursts',
    name: 'Sprint wizard',
    description: 'Intense sprints and long breaks',
    icon: 'observatory',
  },
  {
    id: 'market',
    name: 'Weekend maker',
    description: 'Friday releases and weekend projects',
    icon: 'market',
  },
] as const
export type Example = (typeof examples)[number]['id']

/** Fixed dates, including weekends and breaks, make these examples reproducible offline. */
export function fixture(id: Example) {
  const rng = random(hash('example-' + id))
  const days = Array.from({ length: YEAR }, (_, i) => {
    const date = shiftDay('2025-01-01', i)
    const weekday = new Date(date).getUTCDay()
    const weekend = weekday === 0 || weekday === 6
    const r = rng.next()
    let count = 0
    switch (id) {
      case 'new':
        if (i >= 359) count = [1, 0, 2, 0, 1, 3][i - 359]
        break
      case 'casual':
        if ((i < 94 || i > 140) && r < (weekend ? 0.39 : 0.09)) count = rng.int(1, 5)
        break
      case 'steady':
        if ((i < 182 || i > 193) && (r < (weekend ? 0.28 : 0.88) || (i > 72 && i < 94)))
          count = rng.int(1, 9) + (r < 0.06 ? 6 : 0)
        break
      case 'busy':
        if (![10, 86, 91, 225, 342].includes(i))
          count = rng.int(3, weekend ? 18 : 39) + (i % 23 === 0 ? 23 : 0)
        break
      case 'market':
        if (weekday === 5 || weekend) {
          if (r > 0.14) count = rng.int(2, weekday === 5 ? 13 : 9)
        } else if (r < 0.16) count = rng.int(1, 4)
        break
      case 'bursts':
        if ([4, 88, 162, 217, 332].some((start) => i >= start && i < start + 8))
          count = rng.int(12, 61)
        else if (r < 0.024) count = rng.int(1, 4)
        break
    }
    return { date, count }
  })
  return calendar('example-' + id, days)
}
