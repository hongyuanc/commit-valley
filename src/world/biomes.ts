export const biomes = ['vale', 'dunes', 'frost', 'glow'] as const
export type Biome = (typeof biomes)[number]
export type Frontier = Exclude<Biome, 'vale'>

export const landscape = {
  vale: 'Green Vale',
  dunes: 'Amber Dunes',
  frost: 'Frostpine',
  glow: 'Glowcap Grove',
}

export function isBiome(value: unknown): value is Biome {
  return typeof value === 'string' && Object.hasOwn(landscape, value)
}

// Upgrades reuse a permanent plot. Earning one never displaces another
// resident or changes the chapter attached to the front door.
export const milestones = { cabin: 150, market: 500, cottage: 1000, tower: 1800, fair: 3000 }
const trades = [
  {
    at: milestones.cabin,
    plot: 'cabin',
    dunes: 'Weaver’s house',
    frost: 'Trapper’s lodge',
    glow: 'Spore nursery',
  },
  {
    at: milestones.market,
    plot: 'market',
    dunes: 'Silk bazaar',
    frost: 'Ice market',
    glow: 'Foragers’ market',
  },
  {
    at: milestones.cottage,
    plot: 'cottage',
    dunes: 'Glassworks',
    frost: 'Sled workshop',
    glow: 'Lantern workshop',
  },
  {
    at: milestones.tower,
    plot: 'cabin',
    dunes: 'Caravan tower',
    frost: 'Signal lodge',
    glow: 'Spore tower',
  },
  {
    at: milestones.fair,
    plot: 'market',
    dunes: 'Golden bazaar',
    frost: 'Winter fair',
    glow: 'Firefly fair',
  },
] as const

export function localTrades(biome: Biome) {
  if (biome === 'vale') return []
  return trades.map((t) => ({ at: t.at, name: t[biome], plot: t.plot }))
}
