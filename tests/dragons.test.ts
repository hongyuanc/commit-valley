import { expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { PNG } from 'pngjs'
import { dragonFrame, posesPerStrip } from '../src/art/dragons'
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
  const folder = theme === 'meadow' ? '' : theme + '/'
  const sheet = PNG.sync.read(
    readFileSync(new URL('../src/art/' + folder + 'dragons.png', import.meta.url)),
  )

  if (theme === 'sakura') {
    it.each([1, 2, 3])('carries the bend toward the tail across the loop at size %i', (size) => {
      // Sample the upper outline clear of the mane and the tail flame.
      function back(frame: number, column: number) {
        const [x, y, , height] = dragonFrame(theme, size, frame)
        for (let row = 0; row < height; row++) {
          const pixel = (y + row) * sheet.width + x + column * size
          if (sheet.data[4 * pixel + 3]) return row
        }
        throw new Error('Missing back in frame ' + frame)
      }
      const heights = Array.from({ length: posesPerStrip.sakura }, (_, frame) => back(frame, 21))
      expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThanOrEqual(6 * size)
      for (const [frame, start] of heights.entries()) {
        // The bend reaches the second sample point three ticks later.
        expect(Math.abs(start - back(frame + 3, 24))).toBeLessThanOrEqual(1)
        expect(Math.abs(start - back(frame + 1, 21))).toBeLessThanOrEqual(size + 1)
      }
    })
  }

  it.each([1, 2, 3])(
    `${theme} at size %i has a seamless cycle of crisp, connected painted frames`,
    (size) => {
      const poses = new Set<string>()
      const period = theme === 'sakura' ? 16 : 8
      expect(posesPerStrip[theme]).toBe(period)
      for (let frame = 0; frame < period; frame++) {
        const rect = dragonFrame(theme, size, frame)
        expect(dragonFrame(theme, size, frame + period)).toEqual(rect)
        expect(dragonFrame(theme, size, frame + FPS * LOOP)).toEqual(rect)
        const [x, y, width, height] = rect
        expect(x).toBe(frame * width)
        expect([width, height]).toEqual([34 * size, 37 * size])
        expect(x + width).toBeLessThanOrEqual(sheet.width)
        expect(y + height).toBeLessThanOrEqual(sheet.height)
        const cel = new PNG({ width, height })
        PNG.bitblt(sheet, cel, x, y, width, height, 0, 0)
        const alpha = cel.data.filter((_, i) => i % 4 === 3)
        expect(alpha.every((value) => value === 0 || value === 255)).toBe(true)
        // Leave a transparent pixel between the silhouette and every edge.
        const inset = alpha.every((value, i) => {
          const x = i % width
          return !value || (x > 0 && x < width - 1 && i >= width && i < width * (height - 1))
        })
        expect(inset, 'frame ' + frame).toBe(true)
        expect(connected(alpha, width), 'frame ' + frame).toBe(true)
        // Sharp, single-pixel details disappear in a blown-up thumbnail.
        const colors = new Uint32Array(cel.data.buffer, cel.data.byteOffset, width * height)
        const fine = colors.filter(
          (color, i) => alpha[i] && colors[i - 1] !== color && colors[i + 1] !== color,
        )
        expect(fine.length).toBeGreaterThan(10)
        poses.add(cel.data.toString('base64'))
      }
      expect(poses.size).toBe(period)
    },
  )
}
