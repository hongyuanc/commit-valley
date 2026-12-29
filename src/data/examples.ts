import { calendar, shiftDay, YEAR } from './calendar'
import { hash, random } from '../world/random'

export const examples = [
  { id: 'new', name: 'Newcomer', description: 'First week' },
  { id: 'hobby', name: 'Hobbyist', description: 'Side project' },
  { id: 'casual', name: 'Casual coder', description: 'Weekend work' },
  { id: 'market', name: 'Weekend maker', description: 'Friday releases' },
  { id: 'steady', name: 'Steady builder', description: 'Regular work' },
  { id: 'bursts', name: 'Sprint wizard', description: 'Five sprints' },
  { id: 'busy', name: 'Power coder', description: 'Daily work' },
  { id: 'legacy', name: 'Old timer', description: 'Ten years' },
  { id: 'single', name: 'Release day', description: '20,000 on one day' },
  { id: 'weekly', name: 'Every Friday', description: 'One a week for a year' },
  { id: 'grove', name: 'Garden keeper', description: '250 active days, 45-day streak' },
  { id: 'stargazer', name: 'Stargazer', description: '65 active days, 7-day streak' },
] as const
export type Example = (typeof examples)[number]['id']

/** Fixed dates, including weekends and breaks, make these examples reproducible offline. */
export function fixture(id: Example) {
  const rng = random(hash('example-' + id))
  let active = 0
  const days = Array.from({ length: YEAR }, (_, i) => {
    const date = shiftDay('2025-01-01', i)
    const weekday = new Date(date).getUTCDay()
    const weekend = weekday === 0 || weekday === 6
    const r = rng.next()
    let count = 0
    switch (id) {
      case 'single':
        if (i === 221) count = 20000
        break
      case 'weekly':
        if (weekday === 5) count = 1
        break
      case 'new':
        if (i >= 359) count = [1, 0, 2, 0, 1, 3][i - 359]
        break
      case 'hobby':
        if ((i >= 291 && i < 299) || [305, 311, 318, 325, 329, 335, 342, 349, 353, 360].includes(i))
          count = (i % 5) + 1
        break
      case 'casual':
        if (weekend && i < 7 * 25) count = active++ % 4 === 0 ? 4 : 3
        break
      // A matched pair. Two years of fictional activity with exactly
      // 1,500 contributions each, one steady and one in short releases.
      case 'grove': {
        const work = (day: number) => Math.floor((day * 205) / 319)
        if (i < 45 || (i >= 46 && work(i - 45) > work(i - 46)))
          count = [5, 7, 8, 4, 6][active++ % 5]
        break
      }
      case 'stargazer':
        if (
          [2, 12, 22, 122, 132, 142, 274, 284, 294].some((start) => i >= start && i < start + 7) ||
          i >= 363
        ) {
          const one = active++
          count = one === 64 ? 60 : [13, 32, 25, 20, 29, 16, 10, 35][one % 8]
        }
        break
      case 'legacy':
        if (i % 9 === 2 || i % 21 === 7) count = rng.int(1, 6)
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
        if (i < 7 * 33 && (weekday === 5 || weekend)) count = active++ < 80 ? 9 : 8
        break
      case 'bursts':
        if ([4, 88, 162, 217, 332].some((start) => i >= start && i < start + 8))
          count = rng.int(12, 61)
        else if (r < 0.024) count = rng.int(1, 4)
        break
    }
    return { date, count }
  })
  const handle = id === 'weekly' ? 'friday' : id === 'legacy' ? 'decade' : id
  return calendar('example-' + handle, days)
}

export function exampleHistory(id: Example, days: ReturnType<typeof fixture>['days']) {
  if (id !== 'legacy') return days
  const rng = random(hash('example-legacy-foundation'))
  const older = []
  for (let i = 0; ; i++) {
    const date = shiftDay('2016-01-01', i)
    if (date >= days[0].date) break
    // Keep the founding years, then show different rhythms on the chart,
    // from a quiet December project to a full year of weekday work.
    const weekday = new Date(date).getUTCDay()
    const year = date.slice(0, 4)
    const day = (Date.parse(date) - Date.parse(year + '-01-01')) / 86400000
    let count = 0
    switch (year) {
      case '2018':
        if (day < 26) count = 3
        break
      case '2019':
        if (day < 100) count = 2
        break
      case '2020':
        if (day % 46 < 5) count = 8
        break
      case '2021':
        if (weekday === 6 || weekday === 0) count = 2
        break
      case '2022':
        if (weekday === 5) count = 1
        break
      case '2023':
        if (day >= 360) count = 1
        break
      case '2024':
        if (weekday >= 1 && weekday <= 5) count = 4
        break
      default:
        if (i % 23 === 3 || i % 9 === 4) count = rng.int(1, 6)
    }
    older.push({ date, count })
  }
  return [...older, ...days]
}
