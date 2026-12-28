import { expect, it } from 'vitest'
import type { Sprite } from '../src/art/atlas'
import { footprints } from '../src/art/foundations'
import { type Example, examples, exampleHistory, fixture } from '../src/data/examples'
import { footing, trim, yard } from '../src/render/footing'
import { jetty, landing } from '../src/render/landings'
import { hall, materials } from '../src/render/masonry'
import type { Pen } from '../src/render/pixels'
import { drawHouse } from '../src/render/townhouses'
import { frames } from '../src/art/atlas'
import { plot, plotsFor, type Support } from '../src/render/plots'
import { retainingDepth } from '../src/render/retaining'
import { approach, clearance, streets } from '../src/render/walks'
import { generate } from '../src/world/generate'
import { outpostDoor, shelf } from '../src/world/islets'
import { bank, dry } from '../src/world/land'
import { WIDTH } from '../src/world/model'
import { roads, sampleRoute } from '../src/world/roads'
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

it.each(themes)(
  'joins the hilltop walls to the original entrance and foundation in %s',
  (theme) => {
    const world = { ...valley('steady'), theme }
    for (const kind of ['chapel', 'clockHall', 'keep', 'inn', 'lighthouse', 'treehouse'] as const) {
      const [x, y] = world.land.seat
      const lot = plot({ kind, at: [x, y] }, theme, () => true)!
      const { pen, painted } = trace(() => true)
      hall(materials(pen, world, false), lot, kind === 'keep')
      for (let u = lot.first; u <= lot.last; u++) {
        expect(painted(u - x, lot.wall[u - lot.first] - y - 1), kind).toBe(true)
      }
      for (let i = -lot.half; i <= lot.half; i++) {
        const step = lot.level(lot.door) + Math.floor((i * lot.tilt) / 2)
        expect(painted(lot.door + i - x, step - y - 1), kind).toBe(true)
      }
    }
  },
)

it.each(['hall', 'inn', 'gables', 'watermill'] as const)(
  'projects both faces of the Meadow %s onto the sill',
  (kind) => {
    const lot = plot({ kind, at: [0, 0] }, 'meadow', () => true)!
    const [, , w, h] = frames[kind]
    const front = lot.wall.indexOf(0) + 1
    expect(lot.wall[0]).toBeLessThan(-4)
    expect(lot.wall.at(-1)).toBeLessThan(-4)
    expect(lot.tilt).toBe(1)
    for (const sun of [-1, 1]) {
      const { pen, painted } = trace(
        (x, y) => x >= -Math.floor(w / 2) && x < Math.ceil(w / 2) && y >= -h && y < 0,
      )
      drawHouse(pen, kind, 2, sun, false)
      for (const [i, v] of lot.wall.entries()) {
        const x = lot.first + i
        expect(painted(x, v - 1)).toBe(true)
        expect(painted(x, v)).toBe(false)
        if (i >= 2 && i !== front + 1) expect(v - lot.wall[i - 2]).toBe(i <= front ? 1 : -1)
      }
    }
  },
)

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

it('takes the last few steps to a real road without rerouting walkers or crossing a blocked cell', () => {
  for (const { id } of examples) {
    const base = valley(id)
    const original = structuredClone(base.paths)
    const map = roads(base)
    for (const theme of themes) {
      const world = { ...base, theme }
      const plots = plotsFor(world)
      const clear = clearance(world, plots)
      const { grid } = streets(world, plots)
      for (const lot of plots) {
        const points = approach(world, lot, map, clear)
        const hillStair =
          lot.prop === world.sites[0] && world.land.kind === 'mountain' && !world.land.young
        if (lot.half && !hillStair)
          expect(points.length, id + ' ' + theme + ' ' + lot.prop.kind).toBeGreaterThan(0)
        if (!points.length) continue
        const [x, y] = points.at(-1)!
        expect(map[y * WIDTH + x]).toBeLessThan(0)
        sampleRoute({ points, width: 3 }, (u, v) => {
          if (!clear(u, v) || grid[v * WIDTH + u] >= 0)
            throw new Error(id + ' ' + theme + ' ' + lot.prop.kind + ' ' + [u, v])
        })
      }
    }
    expect(base.paths).toEqual(original)
  }
})

it('finds a side approach when a field and the cliff pinch the front of the hall', () => {
  const world = valley('steady', 'valley-test-48')
  // Keep this west bank narrow enough to pinch the path from the
  // projected hall's landing, even when the survey picks another lot.
  const building = { ...world.sites.find((s) => s.kind === 'hall')!, at: [52, 161] as const }
  world.sites = [building]
  world.props = [building, { kind: 'apple', at: [25, 148] }, { kind: 'poplar', at: [32, 143] }]
  world.fields = [{ at: [71, 176], size: 15, crop: 'wheat' }]
  world.paths = [
    {
      width: 3,
      points: [
        [45, 153],
        [117, 152],
      ],
    },
  ]
  world.neighbors = []
  const [hall] = plotsFor(world)
  const grid = roads(world)
  const open = clearance(world, [hall])
  expect(open(...hall.landing)).toBe(true)
  const path = approach(world, hall, grid, open)
  expect(path.length).toBeGreaterThan(0)
  expect(path[0]).not.toEqual(hall.landing)
  expect(path.every(([x, y]) => open(x, y))).toBe(true)
})

it('honors a one-pixel channel even between two projected steps', () => {
  const world = valley('steady')
  const lot = plotsFor(world).find((lot) => lot.prop.kind === 'hall')!
  const x = lot.last,
    y = lot.landing[1]
  const grid = roads({
    paths: [
      {
        points: [
          [x + 7, y - 10],
          [x + 7, y + 10],
        ],
        width: 2,
      },
    ],
  })
  expect(approach(world, lot, grid, (u) => u !== x + 3)).toEqual([])
  const walk = approach(world, lot, grid, (u, v) => u !== x + 3 || v > y + 5)
  expect(walk.some(([, v]) => v > y + 5)).toBe(true)
})

it('carries the outer foundation into the cliff and stops before the waterfall', () => {
  const world = valley('steady')
  const wall = retainingDepth(world, plotsFor(world))
  expect(wall.some((h) => h > 0)).toBe(true)
  const { land } = world
  expect(
    wall.every((h, x) => h === 0 || (h <= land.depth[x] - 4 && bank(land, x, land.south[x]) >= 4)),
  ).toBe(true)
  const town = valley('busy')
  expect(town.land.square).toBeDefined()
  expect(retainingDepth(town, plotsFor(town)).every((h) => !h)).toBe(true)
})

it('ties the boathouse to the end of the bridge and the jetty on both shores', () => {
  const sides = new Set<number>()
  for (const id of ['legacy', 'steady', 'weekly', 'market'] as const) {
    const world = valley(id)
    for (const isle of world.outposts.filter((isle) => isle.purpose === 'harbor')) {
      const {
        bridge,
        at: [x, y],
      } = isle
      const [u, v] = outpostDoor(isle)
      const end = x > u ? bridge.from : bridge.to
      sides.add(Math.sign(x - u))
      const solid: Support = (a, b) => {
        const { height, z } = shelf(isle, world.region, a)
        return Math.abs(b - z) < height
      }
      for (const theme of themes) {
        const lot = plot({ kind: 'harbor', at: [u, v] }, theme, solid)!
        const { pen, painted } = trace(solid)
        landing(pen, lot, end, theme)
        jetty(pen, lot, isle.at, theme)
        expect(painted(...end)).toBe(true)
        expect(painted(...lot.landing)).toBe(true)
        for (let i = lot.level(x) + lot.rise; i <= y + 14; i++) expect(painted(x, i)).toBe(true)
      }
    }
  }
  expect(sides.size).toBe(2)
})
