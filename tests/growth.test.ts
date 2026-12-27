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
  const { north, south } = generate(profile(total, Math.min(total, 20))).land
  return north.reduce((a, v, i) => a + (v === HEIGHT ? 0 : south[i] - v), 0)
}

it('grows a second island, a village and a town instead of filling the same footprint', () => {
  expect(area(7)).toBeLessThan(area(40))
  expect(area(40)).toBeLessThan(area(250))
  expect(area(250)).toBeLessThan(area(670))
  const camp = generate(profile(7, 3))
  expect(camp.sites.map((s) => s.kind)).toEqual(['camp'])
  expect(camp.land.fire).toBeDefined()
  expect(camp.periods.flatMap((s) => s.days)).toHaveLength(365)
  const settlement = generate(profile(45, 12))
  expect(settlement.land.crossings).toHaveLength(1)
  expect(settlement.fields.map((f) => f.crop)).toEqual(expect.arrayContaining(['greens', 'wheat']))
  expect(settlement.flock).toHaveLength(0)
})

it('ties bridge construction to streaks, even before a major expansion', () => {
  for (const [days, surface] of [
    [6, 'rock'],
    [7, 'timber'],
    [29, 'timber'],
    [30, 'stone'],
  ] as const) {
    const world = generate(profile(92, days))
    expect(world.land.crossings[0].surface).toBe(surface)
    expect(world.sites.some((s) => s.kind === 'tower')).toBe(days >= 14)
  }
})

it('puts the crane on the actual building site and upgrades it into a castle and citadel', () => {
  const first = generate(profile(810, 90)),
    second = generate(profile(1000, 100)),
    last = generate(profile(5000, 100))
  expect(first.sites[0].kind).toBe('scaffold')
  expect(second.sites[0].kind).toBe('keep')
  expect(last.sites[0].kind).toBe('citadel')
  expect(first.land.seat).toEqual(last.land.seat)
  expect(second.land.seat).toEqual(last.land.seat)
  expect(second.identity).toEqual(last.identity)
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

it('extends kingdoms with a harbor, then links a second shelf and sends up an airship', () => {
  for (const { id } of examples) {
    const user = fixture(id).login
    const kingdom = generate(profile(1500, 120, user))
    const empire = generate(profile(3000, 160, user))
    expect(kingdom.outposts.map((d) => d.purpose)).toEqual(['harbor'])
    expect(empire.outposts.map((d) => d.purpose)).toEqual(['harbor', 'cascade'])
    expect(empire.progress.earned.airship).toBeDefined()
    for (const post of empire.outposts) {
      expect(dry(empire.land, ...post.landing, 0)).toBe(true)
      expect(post.bridge.surface).toEqual('stone')
      expect(
        empire.paths.some((p) =>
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

it('makes room for rewards earned over many quiet years on a small homestead', () => {
  const earlier = Array.from({ length: 9 }, (_, i) => ({ date: 2016 + i + '-01-01', count: 1 }))
  const tiny = profile(1, 1)
  const home = generate(tiny, [...earlier, ...tiny.days])
  expect(home.progress.stage.level).toBe(1)
  expect(home.sites.map((s) => s.reward)).toEqual(
    expect.arrayContaining(['district', 'ancient', 'cottage']),
  )
  const sparse = profile(41, 41)
  sparse.days[0].count = 50
  const world = generate(sparse, [...earlier, ...sparse.days])
  expect(world.progress.scores.total).toBe(99)
  expect(world.sites.map((s) => s.reward)).toEqual(
    expect.arrayContaining(['tower', 'ancient', 'mill', 'observatory', 'district']),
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
  const worlds = [840, 1000, 2600, 5000].map((n) => generate(profile(n, 120)))
  for (const reward of ['cottage', 'market', 'fountain', 'mill', 'tower']) {
    const locations = worlds.map((w) => w.sites.find((s) => s.reward === reward)?.at.join('/'))
    expect(locations.every(Boolean)).toBe(true)
    expect(new Set(locations).size).toBe(1)
  }
})

it('gives two 1,500-contribution records different buildings even on the exact same terrain', () => {
  const a = fixture('grove')
  const b = fixture('stargazer')
  const green = generate(a)
  const stars = generate({ ...b, login: a.login })
  expect(green.land.north).toEqual(stars.land.north)
  expect(green.stats).toMatchObject({ total: 1500, active: 250, best: 45 })
  expect(stars.stats).toMatchObject({ total: 1500, active: 65, best: 7 })
  expect(green.progress.stage.name).toEqual('Kingdom')
  expect(stars.progress.stage).toEqual(green.progress.stage)
  const buildings = (w: typeof stars) => w.sites.map((s) => s.kind)
  expect(buildings(green)).toContain('keep')
  expect(buildings(stars)).not.toContain('keep')
  expect(buildings(green)).not.toContain('observatory')
  expect(buildings(stars)).toEqual(expect.arrayContaining(['forge', 'observatory']))
  expect(green.outposts[0].bridge.surface).toBe('stone')
  expect(stars.outposts[0].bridge.surface).toBe('timber')
})
