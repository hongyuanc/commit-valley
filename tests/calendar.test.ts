import { describe, expect, it } from 'vitest'
import { calendar, chapters, shiftDay, stats, validLogin, YEAR } from '../src/data/calendar'
import { examples, fixture } from '../src/data/examples'

describe('calendar normalization', () => {
  it('accepts only a single GitHub login', () => {
    for (const name of ['a', 'a-b2', 'OctoCat', '7'.repeat(39)]) expect(validLogin(name)).toBe(true)
    for (const name of [
      '',
      'x\n',
      '-no',
      '👒',
      'no-',
      'a--b',
      'a_b',
      'a.b',
      'a/b',
      '@name',
      'a'.repeat(40),
    ])
      expect(validLogin(name)).toBe(false)
  })
  it('uses a rolling UTC window even across a leap day', () => {
    const days = Array.from({ length: 371 }, (_, i) => ({
      date: shiftDay('2024-01-01', i),
      count: i,
    }))
    const result = calendar('MiXeD', days.toReversed())
    expect(result.login).toBe('mixed')
    expect(result.days).toEqual(days.slice(-YEAR))
    expect(result.days).toContainEqual({ date: '2024-02-29', count: 59 })
  })
  it('rejects partial or corrupted responses', () => {
    const { days } = fixture('new')
    expect(() => calendar('test', days.slice(2))).toThrow()
    for (const patch of [
      { date: days[1].date },
      { date: '2025-02-31' },
      { count: NaN },
      { count: -1 },
      { count: 1.3 },
    ]) {
      expect(() => calendar('test', [{ ...days[0], ...patch }, ...days.slice(1)])).toThrow()
    }
  })
  it('counts both active and quiet runs at the window edges', () => {
    expect(stats([0, 0, 0, 3, 1, 0, 2, 8, 2, 1].map((count) => ({ count, date: '' })))).toEqual({
      total: 17,
      active: 6,
      best: 4,
      quiet: 3,
      peak: 8,
    })
  })
  it.each(examples)('covers every day in $name exactly once', ({ id }) => {
    const { days } = fixture(id)
    expect(days).toHaveLength(YEAR)
    expect(chapters(days).flatMap((c) => c.days)).toEqual(days)
    expect(fixture(id).days).toEqual(days)
  })
})
