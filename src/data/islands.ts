import { shiftDay, type Day } from './calendar'
import type { RecordBook, View } from './history'
import { readPersonal, type Personal } from '../world/personal'

export function latestYear({ days }: Pick<RecordBook, 'days'>) {
  return Number(days.at(-1)!.date.slice(0, 4))
}

export function viewName(view: View) {
  return view === 'all' ? 'All years' : view === 'rolling' ? 'Last 365 days' : String(view)
}

/** The archive is already sorted and unique. Never fill a missing date with a zero. */
export function islands({ history, days }: Pick<RecordBook, 'history' | 'days'>) {
  const byYear = new Map<number, Day[]>()
  for (const day of history) {
    const year = Number(day.date.slice(0, 4))
    if (!byYear.has(year)) byYear.set(year, [])
    byYear.get(year)!.push(day)
  }
  return [...byYear].reverse().map(([year, entries]) => {
    const end = year === latestYear({ days }) ? days.at(-1)!.date : year + '-12-31'
    const partial = shiftDay(year + '-01-01', entries.length - 1) !== end
    return { year, days: entries, partial }
  })
}

/** Keep the annual, rolling and combined timelines distinct, even when
 * the rolling snapshot overlaps a year with higher saved counts. */
export function viewCalendar({ login, days, history, view }: RecordBook) {
  if (typeof view === 'number') {
    const entries = history.filter((d) => d.date.startsWith(view + '-'))
    if (!entries.length) throw new Error('This year has no recorded dates.')
    return { login, year: view, days: entries, history: entries }
  }
  return { login, days, history: view === 'rolling' ? days : history }
}

export function appearance(book: RecordBook) {
  return typeof book.view === 'number' ? book.islands?.[book.view] : book.personal
}

export function decorate(book: RecordBook, value: Personal): RecordBook {
  if (typeof book.view !== 'number') return { ...book, personal: value }
  const islands = { ...book.islands }
  const personal = readPersonal(value)
  if (personal) islands[book.view] = personal
  else delete islands[book.view]
  return { ...book, islands }
}
