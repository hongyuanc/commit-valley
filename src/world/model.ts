import type { Biome } from './biomes'
import type { Personal } from './personal'
import type { Wonder } from './wonders'
import type { Theme } from './themes'
import type { Islet } from './islets'
import type { Chapter, Day, Stats } from '../data/calendar'
import type { Progress, Reward } from './progression'
import type { Identity } from './identity'
import type { settlement } from './settlement'
import type { Sprite } from '../art/atlas'
import type { Crossing, Terrain } from './terrain'

export const WIDTH = 560
export const HEIGHT = 302
/** Positions are in projected, native pixels. Positive y is closer to the viewer. */
export type Point = readonly [number, number]

export type Land = Terrain

export interface Path {
  crossing?: Crossing
  points: Point[]
  width: number
}

export type Crop = 'wheat' | 'greens' | 'pumpkins'
export interface Field {
  at: Point
  crop: Crop
  size: number
}

export interface Prop {
  at: Point
  kind: Sprite
  flip?: boolean
  chapter?: Chapter
  reward?: Reward
}

export interface Neighbor {
  at: Point
  origin: Point
  kind: 'house' | 'stall' | 'hay' | 'timber'
}

interface Landscape {
  neighbors: Neighbor[]
  /** The calendar fingerprint changes daily. The region stays with the handle. */
  seed: number
  region: number
  biome: Biome
  identity: Identity
  land: Land
  paths: Path[]
  fields: Field[]
  outposts: Islet[]
  flock: Point[]
  props: Prop[]
  mirrored: boolean
}

export interface World extends Landscape {
  year?: number
  personal?: Personal
  wonders: Wonder[]
  settlement: ReturnType<typeof settlement>
  progress: Progress
  history: Day[]
  periods: Chapter[]
  version: number
  theme: Theme
  login: string
  stats: Stats
  sites: (Prop & { chapter: Chapter })[]
}
