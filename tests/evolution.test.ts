import { expect, it } from 'vitest'
import { examples, fixture } from '../src/data/examples'
import { sample } from '../src/data/books'
import { shiftDay } from '../src/data/calendar'
import { timeline } from '../src/export/timeline'
import { LOOP, FPS } from '../src/render/ambient'
import { place } from '../src/world/discovery'
import { atMoment, evolution } from '../src/world/evolution'
import { generate } from '../src/world/generate'
import type { World } from '../src/world/model'

function expectExpansion(previous: World, next: World) {
  expect(next.mirrored).toBe(previous.mirrored)
  for (const field of previous.fields) expect(next.fields).toContainEqual(field)
  for (const yard of previous.neighbors) expect(next.neighbors).toContainEqual(yard)
  // Some homes become scenery when all thirteen chapters have landmarks.
  for (const { kind, at } of previous.props) {
    if (
      ![
        'cottage',
        'cabin',
        'gables',
        'homestead',
        'thatch',
        'bakery',
        'barn',
        'mill',
        'tower',
      ].includes(kind)
    )
      continue
    expect(next.props.find((p) => p.kind === kind)?.at, kind).toEqual(at)
  }
}

it.each(examples)(
  'plays every actual expansion in $name without invented achievements',
  ({ id }) => {
    const { data } = sample(id)
    const world = generate(data, data.history)
    const moments = evolution(world)
    const levels = new Set(Array.from({ length: world.progress.stage.level }, (_, i) => i + 1))
    expect(moments.length).toBeLessThanOrEqual(13)
    expect(evolution(world)).toEqual(moments)
    expect(new Set(moments.map((m) => m.level))).toEqual(levels)
    expect(moments.flatMap((m) => m.rewards).sort()).toEqual(
      Object.keys(world.progress.earned).sort(),
    )
    const clock = timeline(moments.length)
    expect(clock.at(0)).toBe(moments.length - 1)
    expect(clock.at(1.5 * FPS - 1)).toBe(moments.length - 1)
    expect(clock.at(1.5 * FPS)).toBe(0)
    expect(new Set(clock.stops).size).toBe(moments.length)
    let previous = ''
    let last: World | undefined
    for (const [i, moment] of moments.entries()) {
      const frame = atMoment(world, moment)
      if (last) expectExpansion(last, frame)
      last = frame
      expect(frame.history.at(-1)!.date).toBe(moment.date)
      expect(frame.history.length).toBe(moment.index + 1)
      expect(frame.progress.scores.total).toBe(moment.total)
      expect(frame.progress.scores.growth).toBe(moment.growth)
      expect(frame.progress.stage.level).toBe(moment.level)
      expect(frame.identity).toEqual(world.identity)
      if (moment.level >= 4) {
        for (const { kind, at } of frame.sites.slice(1)) {
          if (!['mill', 'market', 'fountain', 'cottage', 'tower', 'hall', 'forge'].includes(kind))
            continue
          expect(world.sites.find((site) => site.kind === kind)?.at, id + ' ' + kind).toEqual(at)
        }
      }
      if (moment.highlight) {
        if (moment.highlight !== 'scaffold') expect(moment.rewards).toContain(moment.highlight)
        expect(place(frame, moment.highlight), moment.date + ' ' + moment.highlight).toBeDefined()
      }
      expect(frame.periods.flatMap((p) => p.days)).toHaveLength(365)
      expect(moment.date > previous).toBe(true)
      previous = moment.date
      expect(clock.at(clock.stops[i])).toBe(i)
    }
    expect(atMoment(world, moments.at(-1)!)).toBe(world)
    expect(clock.at(FPS * (LOOP - 3))).toBe(moments.length - 1)
    expect(clock.at(FPS * LOOP - 1)).toBe(moments.length - 1)
  },
)

it('keeps both planting orders and earlier homes through independent calendar refreshes', () => {
  const { login, days } = fixture('steady')
  for (const sparse of [false, true]) {
    // Seven consecutive days earn wheat first. Weekly visits earn greens first.
    const dates = days.filter((_, i) => !sparse || i % 7 === 0)
    let last: World | undefined
    for (const n of [1, 5, 6, 7, 12, 24, 30, 35, 36, 40, 52, 80, 109, 110, 180, 365]) {
      if (n > dates.length) break
      const through = dates[n - 1].date
      const fresh = days.map(({ date }, i) => ({
        date,
        count: date <= through && (!sparse || i % 7 === 0) ? 1 : 0,
      }))
      const next = generate({ login, days: fresh })
      if (last) expectExpansion(last, next)
      if (n === (sparse ? 6 : 7))
        expect(next.fields.map((f) => f.crop)).toEqual([sparse ? 'greens' : 'wheat'])
      last = next
    }
    expect(last!.fields.length).toBeGreaterThanOrEqual(2)
    expect(last!.neighbors.some((n) => n.kind === 'house')).toBe(true)
  }
})

it('keeps the small houses on the same lane when Every Friday opens its harbor', () => {
  const { data } = sample('weekly')
  const world = generate(data, data.history)
  const houses = evolution(world)
    .filter((m) => m.level >= 4)
    .map((m) => atMoment(world, m).neighbors.filter((n) => n.kind === 'house'))
  expect(houses.length).toBeGreaterThan(1)
  expect(houses[0].length).toBeGreaterThan(0)
  for (const lane of houses.slice(1)) expect(lane).toEqual(houses[0])
})

it('shows the scaffold while both castle requirements are within reach', () => {
  const world = generate(fixture('steady'))
  const stops = evolution(world).map((m) => atMoment(world, m).sites[0].kind)
  expect(stops).toContain('scaffold')
  expect(stops.indexOf('keep')).toBeGreaterThan(stops.indexOf('scaffold'))
})

it('retains one honest scene for an empty calendar or one final-day burst', () => {
  for (const count of [0, 5010]) {
    const { login, days } = fixture('steady')
    const world = generate({
      login,
      days: days.map((d, i) => ({ ...d, count: i === 364 ? count : 0 })),
    })
    const stops = evolution(world)
    expect(stops).toHaveLength(1)
    expect(stops[0].total).toBe(count)
    expect(atMoment(world, stops[0])).toBe(world)
    expect(timeline(1).at(0)).toBe(0)
    expect(timeline(1).at(143)).toBe(0)
  }
})

it('keeps gaps out of the achievement history even when a seasonal frame crosses one', () => {
  const { login, days } = fixture('steady')
  const earlier = Array.from({ length: 6 }, (_, i) => ({
    date: shiftDay('2024-12-22', i),
    count: 1,
  }))
  const world = generate({ login, days }, [...earlier, ...days])
  const january = evolution(world).find((m) => m.date.startsWith('2025-01'))!
  const at = atMoment(world, january)
  expect(at.history.some((d) => d.date === '2024-12-31')).toBe(false)
  expect(at.periods.flatMap((p) => p.days).find((d) => d.date === '2024-12-31')!.count).toBe(0)
  expect(at.progress.scores.best).toBe(6)
})

it('shows the actual dates that link active days and weeks to milestones', () => {
  const world = generate(fixture('steady'))
  const moments = evolution(world)
  for (const reward of ['bridge', 'cottage', 'dragon', 'castle', 'stone'] as const) {
    const date = world.progress.earned[reward]
    expect(moments.find((m) => m.date === date)?.highlight).toBe(reward)
  }
})
