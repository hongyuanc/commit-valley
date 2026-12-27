import { random } from './random'

export const regions = ['river', 'town', 'forest', 'lake', 'islands', 'mountain'] as const
export type Region = (typeof regions)[number]

export const regionName: Record<Region, string> = {
  river: 'Riverside Village',
  mountain: 'Mountain Kingdom',
  forest: 'Forest Sanctuary',
  town: 'Trading Town',
  lake: 'Lakeside Settlement',
  islands: 'Island Colony',
}

// This stream is independent of the coat of arms, color palette and mirror.
// The order and salt are part of the Meadow v2 generation contract.
const TERRAIN_STREAM = 48
export const regionFor = (seed: number) => random(seed + TERRAIN_STREAM).pick(regions)
