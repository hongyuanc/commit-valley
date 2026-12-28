import type { Theme } from '../world/themes'

// Eight painted cels per strip. The second and third strips have their own
// pixel art so the outline stays fine as the dragon approaches the camera.
export const flightStrips = [
  { y: 0, width: 34, height: 37 },
  { y: 37, width: 68, height: 74 },
  { y: 111, width: 102, height: 111 },
] as const
export const posesPerStrip = 8

export function dragonFrame(theme: Theme, size: number, frame: number) {
  const { y, width, height } = flightStrips[size - 1]
  // The Jade dragon undulates more slowly than the two winged dragons.
  const hold = theme === 'sakura' ? 2 : 1
  const cel = Math.floor(frame / hold) % posesPerStrip
  return [cel * width, y, width, height] as const
}
