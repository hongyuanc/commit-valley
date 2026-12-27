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

/** Validate the upstream snapshot. Never silently turn a failed or partial calendar into a forest. */
export function calendar(login: string, days: Day[]): Calendar {
  if (!validLogin(login)) throw new Error('Invalid GitHub username')
  const sorted = days.toSorted((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
  if (sorted.length < YEAR) throw new Error('Incomplete contribution calendar')
  let previous = ''
  for (const { date, count } of sorted) {
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      shiftDay(date, 0) !== date ||
      !Number.isSafeInteger(count) ||
      count < 0
    )
      throw new Error('Invalid contribution day')
    if (previous && shiftDay(previous, 1) !== date)
      throw new Error('Unexpected gap or duplicate in contribution calendar')
    previous = date
  }
  return { login: login.toLowerCase(), days: sorted.slice(-YEAR) }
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
  // Thirteen four-week spans. The last span absorbs the extra day.
  return Array.from({ length: 13 }, (_, i) => {
    const slice = days.slice(i * 28, i === 12 ? days.length : (i + 1) * 28)
    return { index: i, days: slice, ...stats(slice) }
  })
}

export type Chapter = ReturnType<typeof chapters>[number]
