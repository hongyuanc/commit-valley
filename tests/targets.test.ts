import { describe, it, expect } from 'vitest'
import { examples, fixture } from '../src/data/examples'
import { frames } from '../src/art/atlas'
import { generate } from '../src/world/generate'
import { HEIGHT, WIDTH } from '../src/world/model'
import { screenX, targets } from '../src/ui/targets'
import { dayAt, span } from '../src/ui/landmarks'
import { chapters, shiftDay } from '../src/data/calendar'

describe('landmark calendar', () => {
  it.each([28, 29])('selects all %i days at the centers of their cells', (length) => {
    for (const width of [220, 224]) {
      const pitch = (width + 2) / length
      for (let i = 0; i < length; i++) {
        const x = Math.round((i + 0.5) * pitch - 1)
        expect(dayAt(x, width, length)).toBe(i)
      }
      expect(dayAt(-10, width, length)).toBe(0)
      expect(dayAt(width + 10, width, length)).toBe(length - 1)
    }
  })

  it('labels both years when a span crosses New Year', () => {
    const days = fixture('casual').days.map((d, i) => ({ ...d, date: shiftDay('2025-12-28', i) }))
    const [jan, feb] = chapters(days)
    expect(span(jan)).toBe('Dec 28, 2025 – Jan 24, 2026')
    expect(span(feb)).toBe('Jan 25 – Feb 21, 2026')
  })
})

describe('landmark buttons', () => {
  it.each(examples)('keeps every $name landmark selectable on small phones', ({ id }) => {
    const world = generate(fixture(id))
    for (const w of [140, WIDTH / 3, 240, 260, 280, 300, 320, 375, 390, 430, 560, 1120]) {
      const h = Math.round((w / WIDTH) * HEIGHT)
      const boxes = targets(world, w, h)
      expect(boxes.length).toBeGreaterThan(0)
      expect(boxes).toHaveLength(world.sites.length)
      for (const box of boxes) {
        const { site, x, y, width, height } = box
        const centerX = (screenX(world, site.at[0]) * w) / WIDTH
        const centerY = ((site.at[1] - frames[site.kind][3] / 2) * h) / HEIGHT
        const minimum = w >= 320 ? 24 : w >= 240 ? 16 : 10
        expect(width).toBeGreaterThanOrEqual(minimum)
        expect(height).toBeGreaterThanOrEqual(minimum)
        expect(Math.abs(x - centerX)).toBeLessThan(width / 2 - 1)
        expect(Math.abs(y - centerY)).toBeLessThan(height / 2 - 1)
        // The button center also matters for touch and automated navigation.
        for (const other of boxes) {
          if (other === box) continue
          const dx = Math.abs(other.x - x) - other.width / 2
          const dy = Math.abs(other.y - y) - other.height / 2
          expect(Math.max(dx, dy)).toBeGreaterThanOrEqual(0.99)
        }
        // Tapping the center of a sprite should never select a neighbor.
        expect(
          boxes.filter(
            (b) =>
              Math.abs(b.x - centerX) < b.width / 2 + 1 &&
              Math.abs(b.y - centerY) < b.height / 2 + 1,
          ),
        ).toHaveLength(1)
      }
    }
  })
})
