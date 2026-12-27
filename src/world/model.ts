import type { Sprite } from '../art/atlas'

export const WIDTH = 560
export const HEIGHT = 302
/** Positions are in projected, native pixels. Positive y is closer to the viewer. */
export type Point = readonly [number, number]

export interface Land {
  north: number[]
  south: number[]
  depth: number[]
  river: number[]
  radius: number[]
  pond: Point
  poolSize: number
  bridge: Point
}

export interface Path {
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
}

export interface World {
  seed: number
  land: Land
  paths: Path[]
  fields: Field[]
  props: Prop[]
}
