import type { Theme } from '../world/themes'

// Each distance has its own artwork to keep the outline one pixel wide.
export const flightStrips = [
  { y: 0, width: 34, height: 37 },
  { y: 37, width: 68, height: 74 },
  { y: 111, width: 102, height: 111 },
] as const
export const posesPerStrip = { meadow: 8, sakura: 16, neon: 8 } as const

export function dragonFrame(theme: Theme, size: number, frame: number) {
  const { y, width, height } = flightStrips[size - 1]
  const cel = frame % posesPerStrip[theme]
  return [cel * width, y, width, height] as const
}
