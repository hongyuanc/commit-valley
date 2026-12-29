import { expect, it, vi, afterEach } from 'vitest'
import { calendar, shiftDay } from '../src/data/calendar'
import { islands, missingYears } from '../src/data/islands'
import { remember, serialize, restore } from '../src/data/history'
import { fixture } from '../src/data/examples'
import { calendarLookup } from '../server/api'
import { fetchCalendar } from '../server/github'

const current = fixture('steady')
const previous = Array.from({ length: 366 }, (_, i) => ({
  date: shiftDay('2024-01-01', i),
  count: 1,
}))

afterEach(() => vi.unstubAllGlobals())

it('preserves a complete leap year and rejects a shifted or incomplete response', () => {
  expect(calendar('test', previous, 2024).days).toEqual(previous)
  expect(() => calendar('test', previous.slice(1), 2024)).toThrow()
  expect(() => calendar('test', previous, 2023)).toThrow()
  expect(() => calendar('test', current.days, 2024)).toThrow()
})

it('unites overlapping high-water counts while leaving the latest calendar intact', () => {
  const older = previous.concat({ date: current.days[0].date, count: 100 })
  const year = structuredClone(current.days)
  const history = remember(older, current.days)
  expect(history).toHaveLength(731)
  expect(history[366].count).toBe(100)
  expect(remember(current.days, older)).toEqual(history)
  expect(remember(history, current.days)).toEqual(history)
  expect(current.days).toEqual(year)
  expect(missingYears(2025, islands({ ...current, history }))[0]).toBe(2023)
  expect(missingYears(2025, islands({ ...current, history: history.slice(1) }))[0]).toBe(2024)
})

it('can replay a snapshot with a gap across years and strips unrelated inputs', () => {
  const record = { ...current, history: remember(previous.slice(0, 5), current.days) }
  const json = serialize(record)
  expect(restore(json)).toEqual(record)
  const input = JSON.parse(json)
  expect(() => restore(JSON.stringify({ ...input, record: [['2029-01-01', [33]]] }))).toThrow()
  expect(() => restore(JSON.stringify({ ...input, login: 'not valid' }))).toThrow()
  expect(() => restore(JSON.stringify({ ...input, record: [['2024-01-01', [-3]]] }))).toThrow()
  expect(() =>
    restore(
      JSON.stringify({
        ...input,
        record: [
          ['2024-01-01', [1]],
          ['2024-01-01', [1]],
        ],
      }),
    ),
  ).toThrow()
  expect(restore(JSON.stringify({ ...input, extra: 'discard' }))).toEqual(record)
})

it('separates historical requests in the cache and uses inclusive UTC limits', async () => {
  const mock = vi.fn().mockImplementation(async () =>
    Response.json({
      data: {
        user: {
          contributionsCollection: {
            contributionCalendar: {
              weeks: [
                {
                  contributionDays: previous.map((d) => ({
                    date: d.date,
                    contributionCount: d.count,
                  })),
                },
              ],
            },
          },
        },
      },
    }),
  )
  vi.stubGlobal('fetch', mock)
  const lookup = calendarLookup('test-only-marker')
  const { days } = await lookup('test', 2024)
  expect(days).toEqual(previous)
  expect(JSON.parse(mock.mock.calls[0][1].body).variables).toEqual({
    login: 'test',
    from: '2024-01-01T00:00:00Z',
    to: '2024-12-31T23:59:59Z',
  })
  await lookup('test', 2024)
  expect((await lookup('test')).days).toHaveLength(365)
  expect(mock).toHaveBeenCalledTimes(2)
  await expect(lookup('test', 2023)).rejects.toMatchObject({ status: 502 })
})

it('rejects future, fractional and pre-GitHub years before sending a request', async () => {
  const mock = vi.fn()
  vi.stubGlobal('fetch', mock)
  for (const year of [2007, 2021.5, new Date().getUTCFullYear() + 1, 9999, NaN])
    await expect(fetchCalendar('alice', undefined, year)).rejects.toMatchObject({ status: 422 })
  expect(mock).not.toHaveBeenCalled()
})
