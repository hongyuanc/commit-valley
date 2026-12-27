import { afterEach, expect, it, vi } from 'vitest'
import {
  forget,
  fromGitHub,
  keep,
  retrieve,
  sample,
  savedHandles,
  stored,
  temporary,
} from '../src/data/books'
import { shiftDay } from '../src/data/calendar'
import { restore, serialize } from '../src/data/history'
import { progression } from '../src/world/progression'
import { generate, VERSION } from '../src/world/generate'

function storage() {
  const items = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    get length() {
      return items.size
    },
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
    removeItem: (key: string) => items.delete(key),
    key: (i: number) => [...items.keys()][i],
  })
  return items
}

afterEach(() => vi.unstubAllGlobals())

it('remembers earned progress across a rolling calendar without altering seasonal counts', () => {
  const items = storage()
  const old = sample('steady').data
  expect(keep(old)).toBe(true)
  const days = old.days.map(({ date }) => ({ date: shiftDay(date, 365), count: 0 }))
  const book = fromGitHub({ login: old.login, days })
  expect(book.history).toHaveLength(730)
  expect(keep(book)).toBe(true)
  expect(stored(old.login)).toEqual(book)
  const world = generate(book, book.history)
  expect(world.stats.total).toBe(0)
  expect(world.progress.earned.castle).toBe('2025-09-24')
  expect(fromGitHub(old)).toEqual(book)
  expect(savedHandles()).toEqual([old.login])
  expect(Object.keys(JSON.parse([...items.values()][0]))).toEqual([
    'format',
    'generator',
    'login',
    'calendar',
    'record',
  ])
  expect(forget(old.login)).toBe(true)
  expect(savedHandles()).toHaveLength(0)
})

it('keeps profiles separate and recovers from damaged browser storage', () => {
  const items = storage()
  const { data } = sample('new')
  const other = sample('busy').data
  keep(data)
  const key = [...items.keys()][0]
  items.set(key, serialize(other))
  expect(stored(data.login)).toBeUndefined()
  items.set(key, 'truncated')
  expect(fromGitHub(data)).toEqual(data)
  expect(fromGitHub(data, other)).toEqual(data)
  expect(savedHandles()).toEqual([data.login])
})

it('lets a tab with blocked storage retain, export and forget its own record', () => {
  vi.stubGlobal('localStorage', undefined)
  const { data } = sample('hobby')
  expect(keep(data)).toBe(false)
  expect(temporary(data.login)).toBe(true)
  expect(savedHandles()).toEqual([data.login])
  expect(restore(serialize(stored(data.login)!))).toEqual(data)
  expect(forget(data.login)).toBe(true)
  expect(savedHandles()).toEqual([])
})

it('offers all six stages and a ten-year historical record offline', () => {
  const examples = ['new', 'hobby', 'casual', 'market', 'steady', 'busy'] as const
  expect(examples.map((id) => progression(sample(id).data.history).stage.level)).toEqual([
    1, 2, 3, 4, 5, 6,
  ])
  const { data } = sample('legacy')
  const world = generate(data, data.history)
  expect(world.progress.scores.years).toBe(10)
  expect(world.sites.map((s) => s.kind)).toContain('worldTree')
  expect(JSON.parse(serialize(data)).generator).toBe(VERSION)
  expect(restore(serialize(data))).toEqual(data)
})

it('refuses the wrong handle and discards a late response after cancellation', async () => {
  const controller = new AbortController()
  const { data } = sample('new')
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json(data)),
  )
  await expect(retrieve('different-name', controller.signal)).rejects.toThrow('username')
  const result = retrieve(data.login, controller.signal)
  controller.abort()
  await expect(result).rejects.toMatchObject({ name: 'AbortError' })
})
