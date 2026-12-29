import { expect, it } from 'vitest'
import { fromGitHub, sample } from '../src/data/books'
import { shiftDay, type Day } from '../src/data/calendar'
import { remember, restore, serialize } from '../src/data/history'
import { appearance, decorate, islands, latestYear, viewCalendar } from '../src/data/islands'
import { generate } from '../src/world/generate'
import { evolution, atMoment } from '../src/world/evolution'

function days(start: string, length: number, count = 1): Day[] {
  return Array.from({ length }, (_, i) => ({ date: shiftDay(start, i), count }))
}

const leap = days('2024-01-01', 366, 8)
const recent = days('2024-02-01', 365, 0)
const book = { login: 'islander', days: recent, history: remember(leap, recent) }

it('separates year-to-date, leap year, rolling and lifetime growth without mutating the record', () => {
  expect(latestYear(book)).toBe(2025)
  expect(islands(book).map(({ year, days, partial }) => [year, days.length, partial])).toEqual([
    [2025, 30, false],
    [2024, 366, false],
  ])
  const current = viewCalendar({ ...book, view: 2025 })
  expect(current.history).toEqual(recent.slice(-30))
  const year = viewCalendar({ ...book, view: 2024 })
  expect(year.history).toEqual(leap)
  expect(generate(current).progress.earned).toEqual({})
  expect(generate(year).progress.earned.castle).toMatch(/^2024-/)
  expect(viewCalendar({ ...book, view: 'rolling' }).history).toEqual(recent)
  expect(viewCalendar(book).history).toHaveLength(396)
  expect(viewCalendar({ ...book, view: 'all' }).history).toEqual(book.history)
  expect(() => viewCalendar({ ...book, view: 2023 })).toThrow()
})

it('keeps observed dates, including partial years, gaps, empty days and the first week of January', () => {
  const first = days('2025-01-01', 1, 0)
  const history = [...leap.slice(0, 5), ...leap.slice(-3), ...first]
  expect(islands({ history, days: first }).map((i) => i.partial)).toEqual([false, true])
  for (let n = 1; n <= 14; n++) {
    const dates = days('2025-01-01', n, n === 1 ? 0 : 20)
    const world = generate({ login: 'test', year: 2025, days: dates })
    expect(world.periods.flatMap((p) => p.days)).toEqual(dates)
    expect(world.sites.every((s) => s.chapter.days.length)).toBe(true)
    expect(evolution(world).at(-1)?.date).toEqual(dates.at(-1)?.date)
  }
})

it('anchors the island to the handle and year across skins, replay frames and archive changes', () => {
  const year = viewCalendar({ ...book, view: 2024 })
  const world = generate(year)
  const next = generate({ login: book.login, year: 2025, days: days('2025-01-01', 365, 8) })
  expect(world.region).not.toBe(next.region)
  expect(world.identity).not.toEqual(next.identity)
  expect(generate({ ...year, login: 'ISLANDER' }, year.history, 'neon').sites).toEqual(world.sites)
  for (const moment of evolution(world)) {
    const frame = atMoment(world, moment)
    expect(frame.region).toEqual(world.region)
    expect(frame.year).toBe(2024)
    expect(frame.periods.flatMap((p) => p.days)).toEqual(leap.slice(0, moment.index + 1))
  }
  const older = days('2023-01-01', 365)
  const revisited = viewCalendar({ ...book, history: [...older, ...book.history], view: 2024 })
  expect(generate(revisited).seed).toBe(world.seed)
})

it('keeps personal touches and the selected year through refresh and offline travel', () => {
  const a = decorate({ ...book, view: 2024 }, { name: 'Pearl', light: 'night' })
  const b = decorate({ ...a, view: 2025 }, { name: 'Shell', biome: 'frost' })
  const saved = restore(serialize(b))
  expect(saved.view).toBe(2025)
  expect(appearance(saved)?.name).toBe('Shell')
  expect(appearance({ ...saved, view: 2024 })?.name).toBe('Pearl')
  expect(appearance({ ...saved, view: 'all' })).toBeUndefined()
  const fresh = fromGitHub({ login: b.login, days: days('2025-01-01', 365) }, saved)
  expect(fresh.islands).toEqual(saved.islands)
  const raw = JSON.parse(serialize(b))
  raw.view = 2090
  raw.islands[2090] = { name: 'Unknown' }
  expect(restore(JSON.stringify(raw)).view).toBeUndefined()
  expect(restore(JSON.stringify(raw)).islands?.[2090]).toBeUndefined()
  expect(islands(sample('legacy').data)).toHaveLength(10)
})
