import { describe, expect, it } from 'vitest'
import { hash } from '../src/world/random'
import { regions } from '../src/world/regions'
import { bank, onLand } from '../src/world/land'
import { terrain } from '../src/world/terrain'
import { routes } from '../src/world/routes'
import { sampleRoute } from '../src/world/roads'
import { HEIGHT } from '../src/world/model'
import { stats } from '../src/data/calendar'
import { fixture } from '../src/data/examples'

const year = stats(fixture('steady').days)
const cases = ['new', 'steady', 'busy', 'casual', 'market', 'bursts']

describe('Meadow geography', () => {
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
