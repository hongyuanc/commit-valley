import { expect, it } from 'vitest'
import { sample } from '../src/data/books'
import { fixture } from '../src/data/examples'
import { generate } from '../src/world/generate'
import { mooring, shelf, skyIslands } from '../src/world/islets'
import { dry } from '../src/world/land'
import { airshipPosition, dragonOrbit, dragonPosition, place } from '../src/world/discovery'
import { wonders } from '../src/world/wonders'
import { FPS, LOOP } from '../src/render/ambient'
import { WIDTH } from '../src/world/model'

function record(active: number, total: number) {
  const days = fixture('busy').days.map(({ date }, i) => ({
    date,
    count: i >= active ? 0 : Math.floor(total / active) + Number(i < total % active),
  }))
  return { login: 'keeper', days }
}

it('dates each expansion on the later of its two thresholds', () => {
  for (const [id, active, total] of [
    ['beacon', 80, 1000],
    ['skyport', 180, 3000],
  ] as const) {
    const find = (n: number, sum: number) => wonders(record(n, sum).days).find((w) => w.id === id)
    expect(find(active - 1, total * 2)).toBeUndefined()
    expect(find(active + 1, total - 1)).toBeUndefined()
    expect(find(active, total)?.date).toBe(record(active, total).days[active - 1].date)
  }
  expect(skyIslands(generate(fixture('single')))).toEqual([])
  expect(skyIslands(generate(record(72, 784)))).toEqual([])
})

it('preserves the weekly dragon and grows it only when both milestones have happened', () => {
  const weekly = generate(fixture('weekly'))
  expect(place(weekly, 'dragon')?.width).toBe(34)
  const early = generate(record(180, 8000))
  expect(early.wonders.some((w) => w.id === 'elder')).toBe(false)
  expect(place(early, 'dragon')).toBeUndefined()
  const high = generate(record(300, 8000))
  expect(high.wonders.find((w) => w.id === 'elder')?.date).toBe(high.progress.earned.dragon)
  const late = generate(record(300, 5000))
  expect(late.wonders.find((w) => w.id === 'elder')?.date).toBe(late.history[299].date)
  expect(place(late, 'dragon')?.width).toBe(68)
})

it('adds the second lift without moving the first, a house or a field', () => {
  const first = generate(record(180, 2999))
  const last = generate(record(180, 3000))
  const islands = skyIslands(last)
  expect(islands.map((i) => i.purpose)).toEqual(['beacon', 'skyport'])
  expect(islands.slice(0, 1)).toEqual(skyIslands(first))
  expect(last.fields).toEqual(first.fields)
  expect(last.neighbors).toEqual(first.neighbors)
  expect(last.sites.map((s) => s.at)).toEqual(first.sites.map((s) => s.at))
  for (const island of islands) {
    expect(dry(last.land, ...island.landing)).toBe(true)
    const { z, height } = shelf(island, last.region, island.mast[0])
    expect(Math.abs(island.at[1] - z)).toBeLessThan(height)
  }
})

function flightExamples() {
  const mountain = fixture('stargazer')
  const days = mountain.days.map((day, i) => (i < 75 ? day : { ...day, count: 32 }))
  const { data } = sample('legacy')
  const worlds = [
    generate(fixture('busy')),
    generate(fixture('steady')),
    generate({ ...mountain, days }),
    generate(data, data.history),
  ]
  expect(worlds[2].land.kind).toBe('mountain')
  expect(worlds[3].land.kind).toBe('lake')
  return worlds
}

it('crosses the village on both legs of a full loop, even between a mountain and a castle', () => {
  for (const world of flightExamples()) {
    const dock = world.progress.earned.airship ? mooring(world) : null
    const orbit = dragonOrbit(world, dock)
    for (const rate of [FPS, FPS / 2]) {
      const frames = Array.from({ length: LOOP * rate }, (_, i) => dragonPosition(orbit, i / rate))
      for (const returning of [false, true]) {
        const xs = frames.filter((frame) => frame.returning === returning).map((frame) => frame.x)
        expect(Math.max(...xs) - Math.min(...xs), world.land.kind).toBeGreaterThan(WIDTH / 2)
      }
      for (const [i, frame] of frames.entries()) {
        const next = frames[(i + 1) % frames.length]
        expect(Math.hypot(next.x - frame.x, next.y - frame.y)).toBeLessThan(110 / rate)
      }
      expect(dragonPosition(orbit, LOOP)).toEqual(frames[0])
    }
  }
})

it('keeps the cover clear of the skyline and the entire flight clear of the airship', () => {
  for (const world of flightExamples()) {
    const dock = world.progress.earned.airship ? mooring(world) : null
    const orbit = dragonOrbit(world, dock)
    const summit = world.props.find((p) => p.kind === 'peak')
    for (let i = 0; i < LOOP * FPS; i++) {
      const t = i / FPS
      const { x, y, scale } = dragonPosition(orbit, t)
      const gap = (u: number) => Math.abs(u - x) - 17 * scale
      if (i === 0) {
        expect(gap(world.land.seat[0])).toBeGreaterThanOrEqual(39)
        if (summit)
          expect(gap(summit.at[0])).toBeGreaterThanOrEqual(world.land.kind === 'lake' ? 43 : 24)
      }
      expect(y).toBeGreaterThanOrEqual(19 * scale)
      expect(Math.min(x, WIDTH - x)).toBeGreaterThanOrEqual(17 * scale)
      expect(place(world, 'dragon', t)?.at).toEqual([x, y + 18 * scale])
      if (dock) expect(gap(airshipPosition(dock, t)[0])).toBeGreaterThan(dock.width / 2)
    }
  }
})
