import type { Chapter, Stats } from '../data/calendar'
import type { Identity } from './identity'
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
}

export interface Meadow {
  /** The calendar fingerprint changes daily. The region stays with the handle. */
  seed: number
  region: number
  identity: Identity
  land: Land
  paths: Path[]
  fields: Field[]
  flock: Point[]
  props: Prop[]
  mirrored: boolean
}

export interface World extends Meadow {
  version: number
  theme: 'meadow'
  login: string
  stats: Stats
  sites: (Prop & { chapter: Chapter })[]
}
