import { expect, it } from 'vitest'
import { sample } from '../src/data/books'
import { examples, fixture } from '../src/data/examples'
import { generate } from '../src/world/generate'
import { themes } from '../src/world/themes'
import { titles } from '../src/world/titles'
import { titleReason, homeStory } from '../src/ui/settlement'

it.each(examples)('only awards dated titles backed by the $name calendar', ({ id }) => {
  const { data } = sample(id)
  const world = generate(data, data.history)
  const honors = titles(world)
  expect(honors.length).toBeGreaterThan(0)
  expect(new Set(honors.map((t) => t.name)).size).toBe(honors.length)
  for (const theme of themes) {
    expect(titles({ ...world, theme })).toEqual(honors)
    expect(homeStory({ ...world, theme })).not.toMatch(/undefined|NaN/)
  }
  for (const honor of honors) {
    expect(titleReason(honor)).toBeTruthy()
    const index = world.history.findIndex((d) => d.date === honor.date)
    expect(world.history[index]?.count).toBeGreaterThan(0)
    if (honor.reward) expect(world.progress.earned[honor.reward]).toBe(honor.date)
    if (index > 0)
      expect(titles(generate(data, data.history.slice(0, index))).map((t) => t.name)).not.toContain(
        honor.name,
      )
  }
})
it('distinguishes a weekly habit, weekends, an empty calendar and a single-day release', () => {
  const weekly = fixture('weekly')
  expect(titles(generate(weekly))[0]).toMatchObject({
    name: 'The Friday Regular',
    date: '2025-06-27',
  })
  expect(titles(generate(fixture('market')))[0].name).toBe('Weekend Warden')
  expect(titles(generate(fixture('single'))).map((t) => t.name)).toEqual(['The Trailblazer'])
  expect(
    titles(generate({ ...weekly, days: weekly.days.map((day) => ({ ...day, count: 0 })) })),
  ).toEqual([])
})
