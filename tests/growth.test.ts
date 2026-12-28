import { season } from '../src/world/season'
import { expect, it } from 'vitest'
import { examples, fixture } from '../src/data/examples'
import { generate } from '../src/world/generate'
import { remember } from '../src/data/history'
import { shiftDay } from '../src/data/calendar'
import { HEIGHT } from '../src/world/model'
import { dry } from '../src/world/land'
import { sampleRoute } from '../src/world/roads'

function profile(total: number, active: number, login = 'example-steady') {
  const cal = fixture('steady')
  return {
    login,
    days: cal.days.map(({ date }, i) => ({
      date,
      count: i < active ? Math.floor(total / active) + Number(i < total % active) : 0,
    })),
  }
}
const area = (total: number) => {
  const { north, south } = generate(profile(total, total)).land
  return north.reduce((a, v, i) => a + (v === HEIGHT ? 0 : south[i] - v), 0)
}

it('grows a second island, a village and a town instead of filling the same footprint', () => {
  expect(area(4)).toBeLessThan(area(20))
  expect(area(20)).toBeLessThan(area(60))
  expect(area(60)).toBeLessThan(area(155))
  const camp = generate(profile(7, 3))
  expect(camp.sites.map((s) => s.kind)).toEqual(['camp'])
  expect(camp.land.fire).toBeDefined()
  expect(camp.periods.flatMap((s) => s.days)).toHaveLength(365)
  const settlement = generate(profile(45, 12))
  expect(settlement.land.crossings).toHaveLength(1)
  expect(settlement.fields.map((f) => f.crop)).toEqual(expect.arrayContaining(['greens', 'wheat']))
  expect(settlement.flock).toHaveLength(0)
})

it('ties bridge construction to active weeks and the watchtower to five days', () => {
  for (const [days, surface] of [
    [10, 'rock'],
    [13, 'timber'],
    [170, 'timber'],
    [195, 'stone'],
  ] as const) {
    const w = generate(profile(days * 5, days))
    expect((w.land.crossings[0] ?? w.outposts[0].bridge).surface).toBe(surface)
    expect(w.sites.some((s) => s.kind === 'tower')).toBe(true)
  }
  expect(generate(profile(100000, 3)).sites.map((s) => s.kind)).toEqual(['camp'])
})

it('builds the little keep on its scaffold plot and retains it at the final stage', () => {
  const [first, second, last] = [120, 180, 300].map((n) => generate(profile(n * 11, n)))
  expect(first.sites[0].kind).toBe('scaffold')
  expect(second.sites[0].kind).toBe('keep')
  expect(last.sites[0].kind).toBe('keep')
  expect(first.land.seat).toEqual(last.land.seat)
  expect(second.land.seat).toEqual(last.land.seat)
  expect(second.identity).toEqual(last.identity)
  expect(last.outposts).toHaveLength(2)
})

it('holds buildings and roads through a quiet year while updating daily details', () => {
  const snapshot = profile(1550, 160)
  const old = generate(snapshot)
  const quiet = snapshot.days.map((d) => ({ date: shiftDay(d.date, 365), count: 0 }))
  const now = generate({ login: snapshot.login, days: quiet }, remember(snapshot.days, quiet))
  expect(now.stats.total).toBe(0)
  expect(now.seed).not.toBe(old.seed)
  expect(now.progress).toEqual(old.progress)
  expect(now.land).toEqual(old.land)
  expect(now.paths).toEqual(old.paths)
  const plans = (world: typeof now) => world.sites.map(({ at, kind }) => ({ at, kind }))
  expect(plans(now)).toEqual(plans(old))
})

it('keeps early sites, fields and approach roads on solid ground', () => {
  for (const i of [435, 436, 792, 1073, 1125, 1153, 1215, 1218, 1291, 1296, 1334, 1434, 1513]) {
    for (const [total, active] of [
      [9, 7],
      [50, 1],
      [68, 38],
      [160, 80],
      [499, 60],
    ]) {
      const w = generate(profile(total, active, 'ripple-' + i))
      if (active >= 30) expect(w.flock.length).toBeGreaterThan(0)
      for (const { at } of w.sites) expect(dry(w.land, ...at, 0)).toBe(true)
      let valid = true
      for (const path of w.paths) {
        if (!path.crossing)
          sampleRoute(path, (x, y) => {
            valid &&= dry(w.land, x, y, 0)
          })
      }
      for (const {
        at: [x, y],
        size,
      } of w.fields)
        for (let v = -size; v <= size; v++) {
          const radius = 2 * (size - Math.abs(v))
          valid &&= dry(w.land, x - radius, y + v, 0) && dry(w.land, x + radius, y + v, 0)
        }
      expect(valid).toBe(true)
    }
  }
})

it('extends the valley with a harbor, then links a second shelf and sends up an airship', () => {
  for (const { id } of examples) {
    const user = fixture(id).login
    const valley = generate(profile(2200, 200, user))
    const grand = generate(profile(3660, 300, user))
    expect(valley.outposts.map((d) => d.purpose)).toEqual(['harbor'])
    expect(grand.outposts.map((d) => d.purpose)).toEqual(['harbor', 'cascade'])
    expect(grand.progress.earned.airship).toBeDefined()
    for (const post of grand.outposts) {
      expect(dry(grand.land, ...post.landing, 0)).toBe(true)
      expect(post.bridge.surface).toEqual('stone')
      expect(
        grand.paths.some((p) =>
          p.points.some(([u, v]) => Math.hypot(u - post.landing[0], v - post.landing[1]) < 2),
        ),
      ).toBe(true)
    }
  }
})

it('retains gardens and orchards on densely settled headlands', () => {
  for (const i of [1813, 1849, 3445, 4908]) {
    const w = generate(profile(5340, 365, 'ripple-' + i))
    expect(w.fields.map((f) => f.crop)).toEqual(expect.arrayContaining(['wheat', 'greens']))
    expect(w.props.filter((p) => p.reward === 'orchard').length).toBeGreaterThanOrEqual(2)
    expect(w.flock.length).toBeGreaterThan(0)
  }
})

it('lets a few days over ten years grow a village with an ancient tree', () => {
  const earlier = Array.from({ length: 9 }, (_, i) => ({ date: 2016 + i + '-01-01', count: 1 }))
  const tiny = profile(1, 1)
  const home = generate(tiny, [...earlier, ...tiny.days])
  expect(home.progress.stage.level).toBe(3)
  expect(home.sites.map((s) => s.reward)).toEqual(
    expect.arrayContaining(['market', 'ancient', 'cottage']),
  )
  const sparse = profile(41, 41)
  sparse.days[0].count = 50
  const world = generate(sparse, [...earlier, ...sparse.days])
  expect(world.progress.scores.total).toBe(99)
  expect(world.sites.map((s) => s.reward)).toEqual(
    expect.arrayContaining(['tower', 'ancient', 'mill', 'observatory', 'market']),
  )
  for (const site of world.sites) expect(dry(world.land, ...site.at, 0)).toBe(true)
})

it('uses active-day intensity for brass lanterns and seasonal activity for harvests', () => {
  const festival = season({ total: 80, active: 10 })
  expect(festival).toEqual({ average: 8, lanterns: true, harvest: true })
  expect(season({ total: 80, active: 40 }).lanterns).toBe(false)
  expect(season({ total: 79, active: 10 }).lanterns).toBe(false)
  expect(season({ total: 0, active: 0 })).toEqual({ average: 0, lanterns: false, harvest: false })
})

it('keeps established enterprises on their plots while the hilltop is upgraded', () => {
  const worlds = [120, 145, 210, 320].map((n) => generate(profile(n * 11, n)))
  for (const reward of ['cottage', 'market', 'fountain', 'mill', 'tower']) {
    const locations = worlds.map((w) => w.sites.find((s) => s.reward === reward)?.at.join('/'))
    expect(locations.every(Boolean)).toBe(true)
    expect(new Set(locations).size).toBe(1)
  }
})

it('gives two 1,500-contribution records different landscapes and buildings for the same handle', () => {
  const a = fixture('grove')
  const b = fixture('stargazer')
  const green = generate(a)
  const stars = generate({ ...b, login: a.login })
  expect(green.identity).toEqual(stars.identity)
  expect(green.land.square).toBeDefined()
  expect(stars.land.peaks.length).toBeGreaterThan(3)
  expect(stars.land.north).not.toEqual(green.land.north)
  expect(green.stats).toMatchObject({ total: 1500, active: 250, best: 45 })
  expect(stars.stats).toMatchObject({ total: 1500, active: 65, best: 7 })
  expect(green.progress.stage.name).toEqual('Flourishing Valley')
  expect(stars.progress.stage.name).toEqual('Township')
  const buildings = (w: typeof stars) => w.sites.map((s) => s.kind)
  expect(buildings(green)).toContain('keep')
  expect(buildings(stars)).not.toContain('keep')
  expect(buildings(green)).toContain('forge')
  expect(buildings(stars)).toContain('observatory')
  expect(buildings(stars)).not.toContain('forge')
  expect(green.outposts[0].bridge.surface).toBe('stone')
  expect(stars.outposts[0].bridge.surface).toBe('timber')
})

it('frames a quiet clearing with a dry trail to the pond without awarding progress', () => {
  for (let seed = 0; seed < 12; seed++) {
    for (const active of [0, 1, 5, 14]) {
      const w = generate(profile(active, active, 'pond-' + seed))
      const { north, pool, fire } = w.land
      expect(north.filter((y) => y !== HEIGHT).length).toBeGreaterThan(310)
      expect(pool).toBeDefined()
      expect(fire && dry(w.land, fire[0] + 15, fire[1] + 9, 6)).toBe(true)
      expect(w.props.some((prop) => prop.kind === 'wagon' && !prop.reward)).toBe(true)
      if (!active) expect(w.progress.earned).toEqual({})
      if (active < 5) expect(w.sites).toHaveLength(1)
      const trail = w.paths.at(-1)!
      let clear = true
      sampleRoute(trail, (x, y) => {
        clear &&= dry(w.land, x, y, 0)
      })
      expect(clear).toBe(true)
    }
  }
})
