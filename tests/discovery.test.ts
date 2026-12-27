import { frames } from '../src/art/atlas'
import { mooring } from '../src/world/islets'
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
  it('keeps the original cottage and castle visitable beside the academy', () => {
    const { data } = sample('legacy')
    const world = generate(data, data.history)
    for (const reward of ['cottage', 'castle', 'library'] as const)
      expect(locate(world, reward)?.reward).toBe(reward)
    expect(world.outposts.some((o) => o.purpose === 'campus')).toBe(true)
    for (const m of evolution(world)) {
      if (m.highlight) expect(place(atMoment(world, m), m.highlight), m.highlight).toBeDefined()
    }
  })
})

it('leaves room for a full dragon orbit, balloon drift and turning sails', () => {
  for (const seed of [2, 3, 40, 54, 102, 106, 179, 214, 227, 456, 1926]) {
    const world = generate({ ...fixture('busy'), login: 'ripple-' + seed })
    const {
      at: [x, y],
      width,
      height,
      sway,
      lift,
    } = mooring(world)
    const reach = width / 2 + sway
    expect(x - reach).toBeGreaterThanOrEqual(0)
    expect(x + reach).toBeLessThanOrEqual(WIDTH)
    expect(y - height - lift).toBeGreaterThanOrEqual(0)
    expect(Math.abs(x - world.land.seat[0]) - reach).toBeGreaterThan(108 + 25)
    for (const {
      kind,
      at: [u, v],
    } of world.props) {
      const [, , w, h] = frames[kind]
      if (Math.abs(u - x) < (kind === 'mill' ? 32 : w / 2) + reach)
        expect(y + lift, kind + ' on ' + world.login).toBeLessThan(v - (kind === 'mill' ? 61 : h))
    }
  }
})
