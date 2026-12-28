import { expect, it } from 'vitest'
import { frames } from '../src/art/atlas'
import { fixture } from '../src/data/examples'
import { bank } from '../src/world/land'
import { shelf, skySpring } from '../src/world/islets'
import { generate } from '../src/world/generate'
import { sample } from '../src/data/books'
import { evolution, atMoment } from '../src/world/evolution'
import { regions, type Region } from '../src/world/regions'

const rhythms: Record<Region, (index: number) => boolean> = {
  town: () => true,
  forest: (i) => i % 7 === 3 || i % 7 === 4,
  river: (i) => i % 7 < 5,
  islands: (i) => i % 7 === 2 || i > 290,
  mountain: (i) => i % 21 < 6,
  lake: (i) => i % 7 === 0 || i % 7 === 3,
}

it('builds six different street plans from the same handle, 96 active days and 1,500 contributions', () => {
  const source = fixture('steady')
  const worlds = regions.map((kind) => {
    let n = 0
    const days = source.days.map(({ date }, i) => ({
      date,
      count: rhythms[kind](i) && n < 96 ? 15 + Number(n++ < 60) : 0,
    }))
    const w = generate({ ...source, days })
    expect(w.progress.scores).toMatchObject({ active: 96, total: 1500 })
    expect(w.land.kind).toBe(kind)
    const frames = evolution(w).filter((m) => m.level >= 3)
    expect(frames.length).toBeGreaterThan(0)
    for (const m of frames) expect(atMoment(w, m).settlement).toEqual(w.settlement)
    return w
  })
  expect(new Set(worlds.map((w) => w.identity.name)).size).toBe(1)
  expect(new Set(worlds.map((w) => JSON.stringify(w.paths))).size).toBe(6)
  expect(new Set(worlds.map((w) => JSON.stringify(w.land.north))).size).toBe(6)
  expect(new Set(worlds.map((w) => w.sites.map((s) => s.kind).join()))).toHaveLength(6)
})

it('ignores unobserved dates when measuring a seasonal break', () => {
  const data = fixture('busy')
  const history = data.days.filter((_, i) => i < 9 || i > 50)
  expect(generate(data, history).settlement?.longest).toBeLessThan(14)
})

it('gives a long record a ruin while preserving every trophy', () => {
  const { data } = sample('legacy')
  const world = generate(data, data.history)
  expect(world.sites.some((p) => p.kind === 'ruins')).toBe(true)
  expect(world.sites.some((p) => p.kind === 'worldTree')).toBe(true)
})

it('grounds a single mountain and both wooded shoulders from the first market onward', () => {
  const source = fixture('stargazer')
  for (let i = 0; i < 10; i++) {
    const town = generate({ ...source, login: 'snowline-' + i })
    const village = atMoment(
      town,
      evolution(town).find((m) => m.level === 3)!,
    )
    for (const { land, props } of [village, town]) {
      const peaks = props.filter((p) => p.kind === 'peak')
      expect(peaks).toHaveLength(1)
      const [x, y] = peaks[0].at
      // The enlarged sprite includes little trees on both outer slopes.
      expect(Math.max(...land.north.slice(x - 43, x + 43))).toBeLessThanOrEqual(y - 19)
      for (const {
        kind,
        at: [u, v],
      } of props) {
        if (kind === 'spruce' || kind === 'pine' || kind === 'fir')
          expect(land.north[u]).toBeLessThan(v)
      }
    }
    expect(village.sites[0].at).toEqual(town.sites[0].at)
  }
})

it('keeps the sky island in place and dissolves its waterfall halfway to shore', () => {
  const { data } = sample('legacy')
  for (let i = 0; i < 12; i++) {
    const mature = generate({ ...data, login: 'lakeshore-' + i }, data.history)
    const village = atMoment(
      mature,
      evolution(mature).find((m) => m.level === 3)!,
    )
    const spring = skySpring(mature.land, mature.region)!
    expect(spring).toEqual(skySpring(village.land, village.region))
    const { isle, lip, mist } = spring
    const x = isle.at[0]
    const { z, height } = shelf(isle, mature.region, x)
    expect(lip).toBe(z + height)
    for (const { land, props } of [village, mature]) {
      const ridge = props.filter((p) => p.kind === 'peak' || p.kind === 'crag')
      expect(ridge.map((p) => p.at)).toEqual([mature.land.peaks[0]])
      expect(x).toBe(land.peaks[0][0])
      for (const prop of props) {
        if (prop === ridge[0]) continue
        const [, , w, h] = frames[prop.kind]
        if (Math.abs(prop.at[0] - x) < 36 + w / 2)
          expect(prop.at[1] - h).toBeGreaterThanOrEqual(isle.at[1] + 16)
      }
      let shore = lip
      while (shore < land.pool!.at[1] && bank(land, x, shore) > 0) shore++
      expect(mist).toBeGreaterThan(lip)
      expect(mist).toBeLessThan(shore)
      expect(Math.abs(mist - lip - (shore - mist))).toBeLessThanOrEqual(1)
    }
  }
})
