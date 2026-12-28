import { expect, it } from 'vitest'
import { dragonColors, dragonPose, flightCycle } from '../src/art/dragons'
import { FPS, LOOP } from '../src/render/ambient'
import { themes } from '../src/world/themes'

// All visible parts of a dragon must meet at least at a corner, even
// when the tips of the wings and whiskers are only a single pixel wide.
function connected(pixels: Uint8Array, width: number) {
  const start = pixels.findIndex(Boolean)
  if (start < 0) return false
  const seen = new Set([start])
  for (const i of seen) {
    for (let x = -1; x <= 1; x++) {
      if ((i % width) + x < 0 || (i % width) + x >= width) continue
      for (let y = -1; y <= 1; y++) {
        const j = i + x + y * width
        if (pixels[j]) seen.add(j)
      }
    }
  }
  return pixels.every((color, i) => !color || seen.has(i))
}

for (const theme of themes) {
  it.each([1, 2, 3])(
    `${theme} at size %i has a seamless cycle with crisp, connected poses`,
    (size) => {
      const poses = new Set<string>()
      for (let frame = 0; frame < flightCycle[theme]; frame++) {
        const { width, height, pixels } = dragonPose(theme, size, frame)
        expect([width, height]).toEqual([34 * size, 37 * size])
        expect(pixels.every((color) => color < dragonColors[theme].length)).toBe(true)
        expect(connected(pixels, width)).toBe(true)
        // A magnified thumbnail would have no single-pixel ink runs.
        const fineInk = pixels.filter(
          (color, i) => color === 1 && pixels[i - 1] !== 1 && pixels[i + 1] !== 1,
        )
        expect(fineInk.length).toBeGreaterThan(2)
        const nextLoop = dragonPose(theme, size, frame + FPS * LOOP)
        expect(Buffer.from(pixels).equals(nextLoop.pixels)).toBe(true)
        poses.add(Buffer.from(pixels).toString('base64'))
      }
      expect(poses.size).toBe(flightCycle[theme])
    },
  )
}
