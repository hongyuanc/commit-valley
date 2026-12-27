import { describe, expect, it } from 'vitest'
import { frames } from '../src/art/atlas'
import { YEAR, stats } from '../src/data/calendar'
import { examples, fixture } from '../src/data/examples'
import { generate, VERSION } from '../src/world/generate'
import { bank, onLand } from '../src/world/land'
import { HEIGHT, WIDTH } from '../src/world/model'

describe('Meadow', () => {
  it('replays the same dated calendar and canonicalizes handle case', () => {
    const source = fixture('casual')
    const a = generate(source)
    expect(a.version).toBe(VERSION)
    expect(generate({ ...source, login: source.login.toUpperCase() })).toEqual(a)
    const other = generate({ ...source, login: 'another-user' })
    expect(other.seed).not.toBe(a.seed)
    expect(other.land).not.toEqual(a.land)
    expect(other.stats).toEqual(a.stats)
  })

  it('responds to one changed date without moving the river', () => {
    const source = fixture('steady')
    const a = generate(source)
    source.days.find((day) => !day.count)!.count = 1
    const b = generate(source)
    expect(b.seed).not.toBe(a.seed)
    expect(b.region).toBe(a.region)
    expect(b.land.river).toBeDefined()
    expect(b.land.river).toEqual(a.land.river)
    expect(b.sites.map((s) => s.at)).toEqual(a.sites.map((s) => s.at))
    expect(b.stats.active).toBe(a.stats.active + 1)
  })

  it('turns equal totals with different rhythms into different settlements', () => {
    const { days, login } = fixture('steady')
    const regular = generate({ login, days: days.map((d) => ({ ...d, count: 4 })) })
    const burst = generate({
      login,
      days: days.map((d, i) => ({ ...d, count: i % 5 === 0 ? 20 : 0 })),
    })
    expect(regular.stats.total).toBe(burst.stats.total)
    expect(regular.paths[0].width).toBeGreaterThan(burst.paths[0].width)
    expect(regular.sites[0].kind).not.toBe(burst.sites[0].kind)
  })

  it('keeps a welcoming fire and shelter for an entirely quiet year', () => {
    const { days, login } = fixture('new')
    const world = generate({ login, days: days.map((d) => ({ ...d, count: 0 })) })
    expect(world.stats.total).toBe(0)
    expect(world.sites[0].kind).toBe('tent')
    expect(world.land.fire).toBeDefined()
    expect(world.props.length).toBeGreaterThan(4)
    expect(world.fields).toHaveLength(0)
    expect(world.flock).toHaveLength(0)
  })

  it.each(examples)('places a year of activity in $name', ({ id }) => {
    const cal = fixture(id)
    const w = generate(cal)
    expect(w.periods).toHaveLength(13)
    expect(w.sites.length).toBeGreaterThan(0)
    if (w.progress.stage.level >= 4) expect(w.sites).toHaveLength(13)
    expect(new Set(w.sites.map((s) => s.chapter.index)).size).toBe(w.sites.length)
    const dated = w.periods.flatMap((s) => s.days).toSorted((a, b) => a.date.localeCompare(b.date))
    expect(dated).toEqual(cal.days)
    expect(dated).toHaveLength(YEAR)
    expect(w.stats).toEqual(stats(cal.days))
    expect(w.sites[0].chapter.active).toBe(Math.max(...w.periods.map((s) => s.active)))
    const bounds = Object.values(frames)
    expect(bounds.every(([x, y, w, h]) => x >= 0 && y >= 0 && w > 0 && h > 0)).toBe(true)
  })

  it.each([0, 25, 50, 75])('keeps props on land and sites visible from seed %i', (start) => {
    const issues: string[] = []
    const seeds = Array.from({ length: 25 }, (_, i) => start + i)
    if (start === 75) seeds.push(2353)
    for (const i of seeds) {
      const w = generate({ ...fixture(examples[i % examples.length].id), login: 'valley-' + i })
      for (const [x, y] of w.flock) {
        if (!onLand(w.land, x, y, 6) || bank(w.land, x, y) < 9) issues.push(i + ': sheep in water')
        if (
          w.fields.some(
            ({ at: [u, v], size }) => Math.abs(x - u) + 2 * Math.abs(y - v) < 2 * size + 10,
          )
        )
          issues.push(i + ': sheep in crops')
      }
      for (const path of w.paths) {
        for (const [x, y] of path.points) {
          if (!onLand(w.land, x, y)) issues.push(i + ': road off cliff')
        }
      }
      for (const {
        kind,
        at: [x, y],
        chapter,
      } of w.props) {
        const [, , width, height] = frames[kind]
        if (
          !onLand(w.land, x, y) ||
          x - width / 2 < 0 ||
          x + width / 2 > WIDTH ||
          y - height < 0 ||
          y >= HEIGHT
        )
          issues.push(i + ': outside ' + kind)
        if (kind !== 'peak' && kind !== 'crag' && bank(w.land, x, y) < 0)
          issues.push(i + ': submerged ' + kind)
        if (!chapter) continue
        for (const {
          kind: front,
          at: [u, v],
        } of w.props) {
          if (v <= y) continue
          const [, , fw, fh] = frames[front]
          const overlap = Math.max(
            0,
            Math.min(x + width / 2, u + fw / 2) - Math.max(x - width / 2, u - fw / 2),
          )
          const area = overlap * (y - Math.max(y - height, v - fh))
          if (area > width * height * 0.45) issues.push(i + ': ' + front + ' hides ' + kind)
        }
      }
    }
    expect(issues).toEqual([])
  })
})
