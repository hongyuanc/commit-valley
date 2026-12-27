import { expect, it } from 'vitest'
import { fixture, exampleHistory } from '../src/data/examples'
import { generate } from '../src/world/generate'
import { atMoment, evolution } from '../src/world/evolution'
import { themes } from '../src/world/themes'

it.each(['single', 'weekly', 'legacy'] as const)(
  'keeps the same %s world and timeline in every theme',
  (id) => {
    const data = fixture(id)
    const record = exampleHistory(id, data.days)
    const original = generate(data, record)
    const story = evolution(original)
    expect(original.theme).toBe('meadow')
    for (const theme of themes) {
      const world = generate(data, record, theme)
      expect(world).toEqual({ ...original, theme })
      expect(evolution(world)).toEqual(story)
      expect(atMoment(world, story[0]).theme).toBe(theme)
      expect(atMoment(world, story.at(-1)!)).toBe(world)
    }
  },
)
