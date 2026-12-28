import { expect, it } from 'vitest'
import { sample } from '../src/data/books'
import { readSnapshot, serialize } from '../src/data/history'
import { biomes, localTrades } from '../src/world/biomes'
import { atMoment, evolution } from '../src/world/evolution'
import { generate } from '../src/world/generate'
import { themes } from '../src/world/themes'
import { landmark } from '../src/ui/landmarks'

it('keeps a handle’s landscape as the settlement grows and the year rolls over', () => {
  const { data } = sample('steady')
  const defaults = new Set<string>()
  for (let i = 0; i < 24; i++) {
    const login = 'villager-' + i
    const world = generate({ ...data, login })
    defaults.add(world.biome)
    const young = generate({ ...sample('new').data, login: login.toUpperCase() })
    expect(young.biome).toBe(world.biome)
  }
  expect(defaults).toEqual(new Set(biomes))
})

it.each(biomes)(
  'keeps the %s landscape through a snapshot, all skins and every replay chapter',
  (biome) => {
    const { data } = sample('steady')
    const base = generate(data)
    const saved = readSnapshot(serialize({ ...data, personal: { biome } }, 'sakura'))
    for (const theme of themes) {
      const world = generate(saved.data, saved.data.history, theme)
      expect(world.biome).toBe(biome)
      expect(world.seed).toBe(base.seed)
      expect(world.sites).toEqual(base.sites)
      expect(world.progress).toEqual(base.progress)
      expect(world.paths).toEqual(base.paths)
      if (theme === saved.theme)
        for (const moment of evolution(world)) expect(atMoment(world, moment).biome).toBe(biome)
    }
  },
)

it.each(['dunes', 'frost', 'glow'] as const)(
  'upgrades local trades on their original plots in %s',
  (biome) => {
    const world = generate({ ...sample('busy').data, personal: { biome } })
    const trades = localTrades(biome)
    expect(trades.map((t) => t.at)).toEqual([150, 500, 1000, 1800, 3000])
    for (const { at, plot, name } of trades) {
      const site = world.sites.find((p) => p.kind === plot)!
      world.progress.scores.growth = at - 1
      expect(landmark(world, site).name).not.toBe(name)
      world.progress.scores.growth = at
      expect(landmark(world, site).name).toBe(name)
    }
  },
)
