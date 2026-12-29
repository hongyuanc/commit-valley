export interface Day {
  date: string
  count: number
}

export interface Calendar {
  login: string
  days: Day[]
}

export const YEAR = 365
const DAY_MS = 86_400_000
export const validLogin = (value: string) =>
  /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/i.test(value)

export function shiftDay(date: string, offset: number) {
  return new Date(Date.parse(date) + offset * DAY_MS).toISOString().slice(0, 10)
}

export function validateDay({ date, count }: Day) {
  if (
    typeof date !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    shiftDay(date, 0) !== date ||
    !Number.isSafeInteger(count) ||
    count < 0 ||
    count > 2_147_483_647
  )
    throw new Error('Invalid contribution day')
  return { date, count }
}

/** Preserve leap day in a historical year. Reject an incorrect range, even
 * when the provider silently returned a valid but different year. */
export function calendar(login: string, days: Day[], year?: number): Calendar {
  if (typeof login !== 'string' || !validLogin(login)) throw new Error('Invalid GitHub username')
  const sorted = days
    .map(validateDay)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
  if (sorted.length < YEAR) throw new Error('Incomplete contribution calendar')
  let previous = ''
  for (const { date } of sorted) {
    if (previous && shiftDay(previous, 1) !== date)
      throw new Error('Unexpected gap or duplicate in contribution calendar')
    previous = date
  }
  if (year === undefined) return { login: login.toLowerCase(), days: sorted.slice(-YEAR) }
  const dates = sorted.filter((day) => day.date.startsWith(year + '-'))
  if (dates[0]?.date !== year + '-01-01' || dates.at(-1)?.date !== year + '-12-31')
    throw new Error('Incomplete contribution year')
  return { login: login.toLowerCase(), days: dates }
}

export function stats(days: Day[]) {
  let total = 0,
    active = 0,
    best = 0,
    streak = 0,
    gap = 0,
    quiet = 0,
    peak = 0
  for (const { count } of days) {
    total += count
    peak = Math.max(peak, count)
    if (count > 0) {
      active++
      streak++
      gap = 0
      best = Math.max(best, streak)
    } else {
      streak = 0
      gap++
      quiet = Math.max(quiet, gap)
    }
  }
  return { total, active, best, quiet, peak }
}

export type Stats = ReturnType<typeof stats>

export function chapters(days: Day[]) {
  // A full year has thirteen four-week spans plus the extra day(s).
  // A shorter island shares only observed days across nonempty chapters.
  const count = Math.min(13, days.length)
  const boundary = (i: number) =>
    days.length >= 364 ? i * 28 : Math.floor((i * days.length) / count)
  return Array.from({ length: count }, (_, i) => {
    const slice = days.slice(boundary(i), i === count - 1 ? days.length : boundary(i + 1))
    return { index: i, days: slice, ...stats(slice) }
  })
}

export type Chapter = ReturnType<typeof chapters>[number]
