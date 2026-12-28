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

  it.each([1, 2, 3])(
    `${theme} at size %i has a seamless cycle of crisp, connected painted frames`,
    (size) => {
      const poses = new Set<string>()
      for (let frame = 0; frame < 16; frame++) {
        const rect = dragonFrame(theme, size, frame)
        expect(dragonFrame(theme, size, frame + FPS * LOOP)).toEqual(rect)
        const [x, y, width, height] = rect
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
      expect(poses.size).toBe(posesPerStrip)
    },
  )
}
