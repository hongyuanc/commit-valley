import type { Sprite } from './atlas'
import type { Theme } from '../world/themes'
import { footprints } from './foundations'

function frame(width: number, corner: number, height: number, pitch: number) {
  // Both the timber and its stone footing meet this same stepped sill.
  const rise = (u: number) => Math.floor(Math.abs(u - corner) / 2)
  const contact = [-width, ...Array.from({ length: 2 * width + 1 }, (_, i) => rise(i - width))]
  return { width, corner, height, pitch, rise, contact }
}
export type Frame = ReturnType<typeof frame>
export const houses: Partial<Record<Sprite, Frame>> = {
  hall: frame(21, 5, 23, 16),
  inn: frame(19, 5, 17, 11),
  gables: frame(15, 5, 14, 10),
  watermill: frame(16, 6, 17, 12),
}

export function contactFor(kind: Sprite, theme: Theme) {
  return (theme === 'meadow' && houses[kind]?.contact) || footprints[theme][kind]
}
