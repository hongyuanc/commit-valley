import { themes, type Theme } from '../src/world/themes'
import { expect, it } from 'vitest'
import { drawBridge, frontRail } from '../src/render/bridges'
import type { Pen } from '../src/render/pixels'
import { deck, span } from '../src/world/bridges'
import { sampleRoute } from '../src/world/roads'
import type { Crossing } from '../src/world/terrain'

/** Capture the real integer fills, without bringing a DOM into world tests. */
function paint(bridge: Crossing, theme: Theme) {
  const pixels = new Set<number>()
  const index = (x: number, y: number) => y * 1024 + x
  const pen = {
    fillRect(x: number, y: number, w: number, h: number) {
      if (![x, y, w, h].every(Number.isInteger) || w < 1 || h < 1)
        throw new Error('Invalid bridge pixel')
      for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) pixels.add(index(x + i, y + j))
    },
  } as Pen
  drawBridge(pen, bridge, theme, true)
  frontRail(pen, bridge, theme)
  return (x: number, y: number) => pixels.has(index(x, y))
}

for (const theme of themes)
  it.each(['timber', 'stone'] as const)(
    theme + ' joins both rails to the %s deck without holes on either slope',
    (surface) => {
      const errors: string[] = []
      for (const dy of [-76, -54, -32, -10, 0, 10, 32, 54, 76]) {
        for (const style of ['arch', 'rope'] as const) {
          const bridge: Crossing = { from: [30, 110], to: [91, 110 + dy], surface, style }
          const { edge, left, right, column, length } = span(bridge)
          const filled = paint(bridge, theme)
          for (let x = left; x <= right; x++) {
            const { top, bottom } = column(x)
            if (top > bottom) errors.push('empty column ' + x)
            for (let y = top; y <= bottom; y++) if (!filled(x, y)) errors.push('hole at ' + [x, y])
          }
          for (let i = 0; i <= length; i++)
            for (const side of [-1, 1]) {
              const [x, y] = edge(i, side)
              const { top, bottom } = column(x)
              if (y !== (side > 0 ? bottom : top)) errors.push('rail at ' + [x, y])
            }
          expect(deck(bridge, 0)).toEqual(bridge.from)
          expect(deck(bridge, 1)).toEqual(bridge.to)
          sampleRoute({ crossing: bridge, points: [bridge.from, bridge.to], width: 4 }, (x, y) => {
            if (!filled(x, y)) errors.push('footfall at ' + [x, y])
          })
        }
      }
      expect(errors).toEqual([])
    },
  )
