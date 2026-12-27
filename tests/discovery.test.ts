import { describe, expect, it } from 'vitest'
import { examples, fixture } from '../src/data/examples'
import { sample } from '../src/data/books'
import { locate } from '../src/ui/visits'
import { generate } from '../src/world/generate'
import { place } from '../src/world/discovery'
import { catalog, upgrades, type Reward } from '../src/world/progression'
import { evolution, atMoment } from '../src/world/evolution'
import { HEIGHT, WIDTH } from '../src/world/model'
import { FPS, LOOP } from '../src/render/ambient'

describe('Chronicle pins', () => {
  it.each(examples)('can find every visible discovery in $name', ({ id }) => {
    const { data } = sample(id)
    const world = generate(data, data.history)
    const { earned } = world.progress
    for (const goal of catalog) {
      const next = upgrades[goal.id]
      const spot = locate(world, goal.id)
      if (goal.id === 'castle' && world.sites[0].kind === 'scaffold') {
        expect(spot).toBe(world.sites[0])
        continue
      }
      if (!earned[goal.id] || (next && earned[next])) {
        expect(spot, goal.name).toBeUndefined()
        continue
      }
      expect(spot?.reward, goal.name).toBe(goal.id)
      expect(world.periods).toContain(spot?.chapter)
      if (spot?.kind) expect(world.sites).toContain(spot)
      else
        expect(
          spot?.chapter.days.some((d) => d.date === earned[goal.id]) ||
            spot?.chapter === world.periods.at(-1),
        ).toBe(true)
    }
  })
  it('keeps moving pins with their reward across the entire loop', () => {
    const world = generate(fixture('busy'))
    for (const id of ['airship', 'dragon'] as Reward[]) {
      const initial = place(world, id)!
      expect(place(world, id, LOOP)).toEqual(initial)
      expect(place(world, id, LOOP / 4)?.at).not.toEqual(initial.at)
      for (let i = 0; i < LOOP * FPS; i++) {
        const {
          at: [x, y],
          width,
          height,
        } = place(world, id, i / FPS)!
        expect(x - width / 2).toBeGreaterThanOrEqual(0)
        expect(x + width / 2).toBeLessThanOrEqual(WIDTH)
        expect(y - height).toBeGreaterThanOrEqual(0)
        expect(y).toBeLessThanOrEqual(HEIGHT)
      }
    }
  })
  it('does not point at a castle already superseded by a citadel', () => {
    const { login, days } = fixture('busy')
    const world = generate({
      login,
      days: days.map(({ date }, i) => ({ date, count: i === 0 ? 5000 : i < 100 ? 1 : 0 })),
    })
    expect(world.progress.earned.castle).toBeTruthy()
    expect(locate(world, 'castle')).toBeUndefined()
    for (const m of evolution(world)) {
      if (m.highlight) expect(place(atMoment(world, m), m.highlight), m.highlight).toBeDefined()
    }
  })
})
