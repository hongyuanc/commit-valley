import { expect, it } from 'vitest'
import { chapters, stats } from '../src/data/calendar'
import { fixture } from '../src/data/examples'
import { hash } from '../src/world/random'
import { regionFor, regions } from '../src/world/regions'
import { terrain } from '../src/world/terrain'
import { settle } from '../src/world/village'
import { sampleRoute } from '../src/world/roads'
import { progression } from '../src/world/progression'
import { dry } from '../src/world/land'

const { days } = fixture('steady')
const year = stats(days)
const spans = chapters(days)

it('finds different parcels even for equal calendars within the same region', () => {
  const layouts = new Map(regions.map((kind) => [kind, new Set<string>()]))
  for (let i = 0; i < 48; i++) {
    const seed = hash('meadow:2:family-' + i)
    const land = terrain(seed, year.quiet)
    const { sites } = settle(land, progression(days), spans, seed)
    // Compare buildings relative to the seat, before the visual mirror.
    const [x, y] = land.seat
    const coords = sites
      .slice(2)
      .map(({ at: [u, v] }) => [Math.round((u - x) / 30), Math.round((v - y) / 30)])
    layouts.get(land.kind)!.add(JSON.stringify(coords))
  }
  for (const collection of layouts.values()) expect(collection.size).toBeGreaterThan(1)
  expect([...layouts.values()].reduce((total, set) => total + set.size, 0)).toBe(48)
})

it.each(regions)('keeps all the %s entrances and approaches on land', (kind) => {
  const seed = Array.from({ length: 128 }, (_, i) => i).find((n) => regionFor(n) === kind)!
  const land = terrain(seed, year.quiet)
  const { sites, paths } = settle(land, progression(days), spans, seed)
  expect(sites).toHaveLength(13)
  expect(sites[0].at).toEqual(land.seat)
  for (const site of sites) expect(dry(land, ...site.at)).toBe(true)
  const errors: string[] = []
  for (const path of paths) {
    if (path.crossing) continue
    sampleRoute(path, (x, y) => {
      if (!dry(land, x, y, 0)) errors.push(x + ',' + y)
    })
  }
  expect(errors).toEqual([])
})
