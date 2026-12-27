import { describe, it, expect } from 'vitest'
import { examples, fixture } from '../src/data/examples'
import { frames } from '../src/art/atlas'
import { generate } from '../src/world/generate'
import { HEIGHT, WIDTH } from '../src/world/model'
import { screenX, targets } from '../src/ui/targets'

describe('landmark buttons', () => {
  it.each(examples)('keeps every $name landmark selectable on small phones', ({ id }) => {
    const world = generate(fixture(id))
    for (const w of [320, 375, 390, 430]) {
      const h = Math.round((w / WIDTH) * HEIGHT)
      const boxes = targets(world, w, h)
      expect(boxes).toHaveLength(13)
      for (const box of boxes) {
        const { site, x, y, width, height } = box
        const centerX = (screenX(world, site.at[0]) * w) / WIDTH
        const centerY = ((site.at[1] - frames[site.kind][3] / 2) * h) / HEIGHT
        expect(width).toBeGreaterThanOrEqual(24)
        expect(height).toBeGreaterThanOrEqual(24)
        expect(Math.abs(x - centerX)).toBeLessThan(width / 2)
        expect(Math.abs(y - centerY)).toBeLessThan(height / 2)
        // Tapping the center of a sprite should never select a neighbor.
        expect(
          boxes.filter(
            (b) => Math.abs(b.x - centerX) < b.width / 2 && Math.abs(b.y - centerY) < b.height / 2,
          ),
        ).toHaveLength(1)
      }
    }
  })
})
