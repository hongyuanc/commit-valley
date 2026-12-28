import { readPersonal, type Personal } from '../world/personal'
import { isTheme, type Theme } from '../world/themes'
import { VERSION } from '../world/version'
import { calendar, shiftDay, validateDay, type Calendar, type Day } from './calendar'

/** Count each UTC date once. Refreshing a graph, including the same partial
 * day, can only add to the best observation for that date. No invented days
 * fill gaps in the archive. The live calendar remains a separate snapshot. */
export function remember(previous: Day[], incoming: Day[]): Day[] {
  const dates = new Map<string, number>()
  for (const group of [previous, incoming]) {
    for (const { date, count } of group) {
      dates.set(date, Math.max(count, dates.get(date) ?? 0))
    }
  }
  return Array.from(dates, ([date, count]) => ({ date, count })).sort((a, b) =>
    a.date < b.date ? -1 : a.date > b.date ? 1 : 0,
  )
}

export interface RecordBook extends Calendar {
  history: Day[]
  personal?: Personal
}

/** Compact, portable, network-free snapshot. A run begins at an explicit
 * UTC date and stops before the next missing day. */
const signature = 'commit-valley/1'
type Run = [string, number[]]

function pack(days: Day[]) {
  const runs: Run[] = []
  let last = ''
  for (const day of days) {
    if (!last || shiftDay(last, 1) !== day.date) runs.push([day.date, []])
    runs.at(-1)![1].push(day.count)
    last = day.date
  }
  return runs
}

function unpack(runs: Run[]): Day[] {
  if (!Array.isArray(runs)) throw new Error('Missing dates')
  const result: Day[] = []
  for (const [start, counts] of runs) {
    validateDay({ date: start, count: 0 })
    if (!Array.isArray(counts) || !counts.length || counts.length + result.length > 36525)
      throw new Error('Invalid date range')
    for (let i = 0; i < counts.length; i++) {
      const day = validateDay({ date: shiftDay(start, i), count: counts[i] })
      if (day.date <= '2007-12-31' || day.date <= (result.at(-1)?.date ?? ''))
        throw new Error('Invalid chronology')
      result.push(day)
    }
  }
  return result
}

export function serialize({ login, days, history, personal }: RecordBook, theme?: Theme) {
  return JSON.stringify({
    format: signature,
    generator: VERSION,
    theme,
    login,
    calendar: pack(days),
    record: pack(history),
    personal: readPersonal(personal),
  })
}

export function restore(json: string): RecordBook {
  return readSnapshot(json).data
}

export function readSnapshot(json: string): { data: RecordBook; theme: Theme } {
  if (json.length > 1_000_000) throw new Error('File too large')
  const data = JSON.parse(json)
  if (data?.format !== signature) throw new Error('Unknown file format')
  const present = unpack(data.calendar)
  const current = calendar(data.login, present)
  if (present.length !== current.days.length) throw new Error('Expected one recent year')
  const record = unpack(data.record)
  if (record.length && record.at(-1)!.date > present.at(-1)!.date)
    throw new Error('Record is newer than this calendar')
  return {
    data: { ...current, history: remember(record, present), personal: readPersonal(data.personal) },
    theme: isTheme(data.theme) ? data.theme : 'meadow',
  }
}

/** Work backwards from the first gap, including across leap years. A
 * partial current year is never sent as a historical request. */
export function missingYear({ days, history }: RecordBook): number | undefined {
  const counts = new Map<number, number>()
  for (const day of history) {
    const year = Number(day.date.slice(0, 4))
    counts.set(year, 1 + (counts.get(year) ?? 0))
  }
  for (let y = Number(days.at(-1)!.date.slice(0, 4)) - 1; y >= 2008; y--) {
    const leap = shiftDay(y + '-02-28', 1).endsWith('02-29')
    if (counts.get(y) !== (leap ? 366 : 365)) return y
  }
}
