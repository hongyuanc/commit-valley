import { expect, it } from 'vitest'
import { sample } from '../src/data/books'
import { examples } from '../src/data/examples'
import { generate } from '../src/world/generate'
import { dry, reserved } from '../src/world/land'
import { WIDTH, type Point } from '../src/world/model'
import { roads, sampleRoute } from '../src/world/roads'

function distance([x, y]: Point, [u, v]: Point) {
  return Math.hypot(x - u, 2 * (y - v))
}

it.each(examples)('groups the market and farm on the streets of $name', ({ id }) => {
  const { data } = sample(id)
  const world = generate(data, data.history)
  if (world.progress.stage.level <= 2) {
    expect(world.neighbors).toEqual([])
    return
  }
  const { sites, fields, neighbors, land } = world
  const market = sites.find((s) => s.kind === 'market')!
  const fountain = sites.find((s) => s.kind === 'fountain')
  const cottage = sites.find((s) => s.kind === 'cottage')!
  const mill = sites.find((s) => s.kind === 'mill')!
  const wheat = fields.find((f) => f.crop === 'wheat')!
  if (fountain) expect(distance(market.at, fountain.at)).toBeLessThan(55)
  expect(distance(market.at, cottage.at)).toBeLessThan(100)
  expect(distance(mill.at, wheat.at)).toBeLessThan(100)

  const streets = roads(world)
  expect(neighbors.some((n) => n.kind === 'house')).toBe(true)
  for (const { at, origin, kind } of neighbors) {
    const [x, y] = at
    expect(reserved(land, x, y, 10)).toBe(false)
    expect(streets[y * WIDTH + x]).toBeGreaterThanOrEqual(1)
    // An outbuilding and its yard belong on the same bank.
    sampleRoute({ points: [origin, at], width: 2 }, (u, v) => {
      expect(dry(land, u, v, 1)).toBe(true)
    })
    if (kind === 'hay') expect(origin).toEqual(mill.at)
    if (kind === 'stall') expect(origin).toEqual(market.at)
  }
})
