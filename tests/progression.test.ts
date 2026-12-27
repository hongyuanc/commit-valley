import { expect, it } from 'vitest'
import { shiftDay } from '../src/data/calendar'
import {
  catalog,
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

it('unlocks a castle only when both goals have been reached and records the actual day', () => {
  const partial = progression(year(Array(99).fill(11)))
  expect(partial.stage.name).toBe('Kingdom')
  expect(partial.earned.castle).toBeUndefined()
  expect(fraction(partial, findReward('castle'))).toBe(0.99)
  expect(upcoming(partial).map((goal) => goal.id)).toContain('castle')
  const full = progression(year(Array(120).fill(11)))
  expect(full.earned.castle).toBe('2024-04-09')
  expect(full.earned.dragon).toBe('2024-04-09')
  expect(full.earned.cottage).toBe('2024-01-01')
  expect(full.earned.bridge).toBe('2024-01-07')
  expect(full.earned.tower).toBe('2024-01-14')
  expect(full.earned.stone).toBe('2024-01-30')
  expect(full.earned.sheep).toBe('2024-01-30')
  expect(full.earned.mill).toBe('2024-02-19')
  expect(full.earned.smithy).toBe('2024-01-23')
})

it('gives equal totals different architecture', () => {
  const steady = progression(year(Array(250).fill(6)))
  const bursts = progression(
    year(Array.from({ length: 365 }, (_, i) => (i % 12 === 0 && i < 360 ? 50 : 0))),
  )
  expect(steady.scores.total).toBe(1500)
  expect(bursts.scores.total).toBe(1500)
  expect(steady.earned.castle).toBeDefined()
  expect(steady.earned.observatory).toBeUndefined()
  expect(bursts.earned.castle).toBeUndefined()
  expect(bursts.earned.observatory).toBeDefined()
  expect(bursts.earned.forge).toBeDefined()
})

it('does not award streaks through missing days or pool separate UTC weeks', () => {
  const pairs = remember(year([1, 1, 1, 1], '2024-02-27'), year([1, 1, 1, 1], '2024-03-04'))
  const p = progression(pairs)
  expect(p.scores).toMatchObject({ total: 8, best: 4, active: 8, months: 2, weeks: 2 })
  expect(p.earned.bridge).toBeUndefined()
  expect(progression(year([1, 1, 1], '2024-01-06')).scores.weeks).toBe(0)
})

it('remembers achievements across a quiet year and can account for every reward', () => {
  const long = Array.from({ length: 10 }, (_, i) =>
    year(Array(120).fill(50), 2010 + i + '-01-01'),
  ).flat()
  const result = progression(long.concat(year(Array(365).fill(0))))
  expect(result.scores.years).toBe(10)
  expect(result.earned.ancient).toBe('2019-01-01')
  expect(Object.keys(result.earned)).toHaveLength(catalog.length)
  expect(upcoming(result)).toEqual([])
  expect(progression([]).earned).toEqual({})
})
