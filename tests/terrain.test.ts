import { describe, expect, it } from 'vitest'
import { hash } from '../src/world/random'
import { regions } from '../src/world/regions'
import { bank, dry, onLand } from '../src/world/land'
import { terrain } from '../src/world/terrain'
import { foundingPlots } from '../src/world/founding'
import { supported } from '../src/world/foundations'
import { routes } from '../src/world/routes'
import { roads, sampleRoute } from '../src/world/roads'
import { HEIGHT, WIDTH } from '../src/world/model'
import { stats } from '../src/data/calendar'
import { fixture } from '../src/data/examples'

const year = stats(fixture('steady').days)
const cases = ['new', 'steady', 'busy', 'casual', 'market', 'bursts']

describe('Meadow geography', () => {
  it.each(regions)('leaves the first homes and crops on dry ground in %s', (kind) => {
    for (const i of [0, 2, 9, 18, 22, 39, 142, 1088]) {
      const seed = hash('meadow:2:ripple-' + i)
      const { buildings, wheat, greens } = foundingPlots(seed)
      const land = terrain(seed, 160, kind)
      const grid = roads({ paths: routes(land, seed, { active: 365 }) })
      for (const name of ['cottage', 'cabin', 'mill', 'tower'] as const)
        expect(supported(land, name, ...buildings[name]), name).toBe(true)
      for (const {
        at: [x, y],
        size,
      } of [wheat, greens]) {
        for (let j = -size; j <= size; j++) {
          const radius = 2 * (size - Math.abs(j))
          for (let u = x - radius; u <= x + radius; u++) {
            if (!dry(land, u, y + j, 1) || grid[(y + j) * WIDTH + u] < 0)
              throw new Error('Occupied field at ' + [u, y + j] + ' for ripple-' + i)
          }
        }
      }
    }
  })

  it('varies the landform, course and crossings across the example handles', () => {
    const types = cases.map((name) => terrain(hash('meadow:2:example-' + name), year.quiet))
    expect(new Set(types.map((t) => t.kind))).toEqual(new Set(regions))
    expect(types.find((t) => t.kind === 'river')?.crossings.map((c) => c.style)).toEqual([
      'arch',
      'arch',
    ])
    expect(types.find((t) => t.kind === 'lake')?.pool?.rx).toBeGreaterThan(90)
    expect(types.find((t) => t.kind === 'mountain')?.peaks.length).toBeGreaterThan(3)
    expect(types.find((t) => t.kind === 'town')?.square).toBeDefined()
    expect(types.find((t) => t.kind === 'forest')?.pool?.rx).toBeLessThan(60)
    const islands = types.find((t) => t.kind === 'islands')!
    expect(islands.crossings.map((c) => c.style)).toEqual(['rope', 'rope'])
    const starts = islands.north.filter((n, x) => n < HEIGHT && islands.north[x - 1] === HEIGHT)
    expect(starts).toHaveLength(3)
  })

  it('keeps the entire traveled route on dry land or a bridge deck', () => {
    const issues = new Set<string>()
    // Include the first few regression seeds for narrow forest edges and bridgeheads.
    for (const id of [...Array.from({ length: 125 }, (_, i) => i), 418, 3590, 9165, 10845]) {
      const seed = hash('meadow:2:sample-' + id)
      const land = terrain(seed, (id % 4) * 90)
      const ways = routes(land, seed, year)
      const dry = (x: number, y: number) => onLand(land, x, y, 1) && bank(land, x, y) > 0
      for (const path of ways) {
        if (path.crossing) {
          if (!path.points.every(([x, y]) => dry(x, y))) issues.add(id + ' bridge')
          continue
        }
        sampleRoute(path, (x, y) => {
          if (!dry(x, y)) issues.add(id + ' road')
        })
      }
    }
    expect([...issues]).toEqual([])
  })
})
