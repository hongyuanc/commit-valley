import { expect, it } from 'vitest'
import { shiftDay } from '../src/data/calendar'
import {
  catalog,
  dailyGrowth,
  findReward,
  fraction,
  progression,
  stages,
  territory,
  upcoming,
} from '../src/world/progression'
import { remember } from '../src/data/history'

function year(counts: number[], first = '2024-01-01') {
  return counts.map((count, i) => ({ date: shiftDay(first, i), count }))
}

it('expands territory precisely on the six boundaries', () => {
  for (const level of stages) {
    expect(territory(level.at)).toBe(level)
    if (level.at) expect(territory(level.at - 1)).toEqual(stages[level.level - 2])
  }
  expect(territory(1_000_000)).toBe(stages[5])
})

it('caps intensity while keeping each daily step precise', () => {
  expect([0, 1, 2, 3, 4, 7, 8, 15, 16, 30, 31, 20000].map(dailyGrowth)).toEqual([
    0, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10,
  ])
  const burst = progression(year([20000]))
  expect(burst.scores).toMatchObject({ growth: 10, total: 20000, active: 1, weeks: 1, months: 1 })
  expect(burst.stage.name).toBe('Homestead')
  expect(burst.earned).toEqual({ camp: '2024-01-01' })
  expect(progression(year([31])).earned).toEqual(burst.earned)
  expect(progression(year(Array(20).fill(1))).scores).toMatchObject({ daily: 100, growth: 120 })
})

it('awards points on returns across week and month boundaries, including gaps and leap days', () => {
  const work = year([1, 1, 1, 0, 0, 1], '2024-02-28')
  const p = progression(work)
  expect(p.scores).toMatchObject({
    total: 4,
    best: 3,
    active: 4,
    months: 2,
    weeks: 2,
    daily: 20,
    growth: 50,
  })
  expect(progression(remember(work, work))).toEqual(p)
  expect(p.earned.bridge).toBeUndefined()
  expect(progression(year([1, 1, 1], '2024-01-06')).scores.weeks).toBe(2)
})

it('tracks the actual date both castle conditions hold', () => {
  const busy = progression(year(Array(140).fill(11)))
  expect(busy.stage.name).toBe('Township')
  expect(busy.earned.castle).toBeUndefined()
  expect(fraction(busy, findReward('castle'))).toBe(busy.scores.growth / 1400)
  expect(upcoming(busy).map((goal) => goal.id)).toContain('castle')
  const full = progression(year(Array(365).fill(11)))
  expect(full.earned).toMatchObject({
    cottage: '2024-01-05',
    tower: '2024-01-05',
    bridge: '2024-01-15',
    mill: '2024-01-30',
    smithy: '2024-04-29',
    castle: '2024-05-20',
    stone: '2024-06-24',
    dragon: '2024-09-30',
  })
  const sparse = Array.from({ length: 80 }, (_, i) => ({
    date: shiftDay('2020-01-01', i * 21),
    count: 1,
  }))
  expect(progression(sparse.slice(0, 79)).earned.castle).toBeUndefined()
  expect(progression(sparse).earned.castle).toBe(sparse[79].date)
})

it('rewards a year of Fridays without encouraging weekend work', () => {
  const fridays = Array.from({ length: 52 }, (_, i) => ({
    date: shiftDay('2023-09-01', i * 7),
    count: 1,
  }))
  const p = progression(fridays)
  expect(p.scores).toMatchObject({ total: 52, active: 52, best: 1, weeks: 52, annual: 52 })
  expect(p.earned.dragon).toBe(fridays[39].date)
  expect(p.earned.harbor).toBeDefined()
  expect(p.earned.tower).toBeUndefined()
  expect(p.stage.name).toBe('Township')
  const fewer = fridays.slice(0, 39)
  const after = Array.from({ length: 3 }, (_, i) => ({
    date: shiftDay(fridays[0].date, (52 + i) * 7),
    count: 1,
  }))
  expect(progression([...fewer, ...after]).earned.dragon).toBeUndefined()
  expect(progression([...fewer, ...fridays.slice(51)]).earned.dragon).toBe(fridays[51].date)
  expect(progression(year(Array(100).fill(7))).earned.dragon).toBeUndefined()
  expect(progression([...fridays, ...year([1], '2026-01-01')]).earned.dragon).toBe(fridays[39].date)
})

it('makes the passage of years count for a quiet maintainer', () => {
  const monthly = Array.from({ length: 96 }, (_, i) => ({
    date: new Date(Date.UTC(2017, i, 14)).toISOString().slice(0, 10),
    count: 1,
  }))
  const p = progression(monthly)
  expect(p.stage.name).toBe('Grand Valley')
  expect(p.earned.library).toBeDefined()
  expect(p.earned.cottage).toBe(monthly[4].date)
  expect(p.earned.dragon).toBeUndefined()
})

it('remembers achievements across a quiet year and can account for every reward', () => {
  const long = Array.from({ length: 10 }, (_, i) =>
    year(Array(300).fill(1), 2010 + i + '-01-01'),
  ).flat()
  const result = progression(long.concat(year(Array(365).fill(0))))
  expect(result.scores.years).toBe(10)
  expect(result.earned.ancient).toBe('2019-01-01')
  expect(Object.keys(result.earned)).toHaveLength(catalog.length)
  expect(upcoming(result)).toEqual([])
  expect(progression([]).earned).toEqual({})
})
