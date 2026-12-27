import { expect, it } from 'vitest'
import type { Sprite } from '../src/art/atlas'
import { footprints } from '../src/art/foundations'
import { type Example, exampleHistory, fixture } from '../src/data/examples'
import { footing, trim, yard } from '../src/render/footing'
import type { Pen } from '../src/render/pixels'
import { plot, plotsFor, type Support } from '../src/render/plots'
import { generate } from '../src/world/generate'
import { dry } from '../src/world/land'
import { WIDTH } from '../src/world/model'
import { roads } from '../src/world/roads'
import { themes } from '../src/world/themes'

function valley(id: Example, login?: string) {
  const data = fixture(id)
  if (login) data.login = login
  return generate(data, exampleHistory(id, data.days))
}

/** Record the same opaque integer fills as the preview and export. */
function trace(solid: Support) {
  const cells = new Set<number>()
  const pen = {
    fillRect(x: number, y: number, w: number, h: number) {
      if (![x, y, w, h].every(Number.isInteger) || w < 1 || h < 1)
        throw new Error('Invalid pixel bounds')
      for (let u = x; u < x + w; u++)
        for (let v = y; v < y + h; v++) {
          if (!solid(u, v)) throw new Error('Unsupported paint at ' + [u, v])
          cells.add(v * WIDTH + u)
        }
    },
  } as Pen
  return { pen, painted: (x: number, y: number) => cells.has(y * WIDTH + x) }
}

it.each(themes)('fits the sill and steps to every measured wall in %s', (theme) => {
  const world = { ...valley('busy'), theme }
  for (const kind of Object.keys(footprints[theme]) as Sprite[]) {
    const lot = plot({ kind, at: [200, 120] }, theme, () => true)!
    expect(lot, kind).toBeDefined()
    const { first, last, door, half, wall, level } = lot
    expect(door - half).toBeGreaterThanOrEqual(first)
    expect(door + half).toBeLessThanOrEqual(last)
    expect(wall.every((v, i) => level(first + i) >= v)).toBe(true)
    for (const span of [1, 2]) {
      expect(
        wall.slice(span).every((_, i) => Math.abs(level(first + i) - level(first + i + span)) <= 1),
      ).toBe(true)
    }
    if (!half) continue
    const { pen, painted } = trace(lot.solid)
    footing(pen, world, lot)
    // No daylight between the last opaque wall pixel and the first course.
    expect(
      wall.every((v, i) => painted(first + i, v)),
      kind,
    ).toBe(true)
    expect(painted(door, level(door))).toBe(true)
  }
})

it('steps down at the shore and keeps every course, hedge and clamp on land', () => {
  const tight: [Example, number][] = [
    ['weekly', 83],
    ['steady', 136],
    ['bursts', 142],
    ['legacy', 388],
    ['casual', 1087],
  ]
  for (const [id, i] of tight) {
    const base = valley(id, 'valley-test-' + i)
    for (const theme of themes) {
      const world = { ...base, theme }
      const grid = roads(world)
      const { pen } = trace((x, y) => dry(world.land, x, y, 1))
      for (const lot of plotsFor(world)) {
        yard(pen, world, lot, grid)
        footing(pen, world, lot)
        trim(pen, world, lot)
      }
    }
  }
})
