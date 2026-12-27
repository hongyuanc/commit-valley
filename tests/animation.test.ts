import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { village, capitals, rewards } from '../src/art/atlas'
import { examples, fixture } from '../src/data/examples'
import { FPS, LOOP } from '../src/render/ambient'
import { travelers } from '../src/render/villagers'
import { generate } from '../src/world/generate'

it.each([
  ['meadow', village],
  ['landmarks', capitals],
  ['rewards', rewards],
] as const)('keeps all %s rectangles separated and inside the real PNG', (name, frames) => {
  const sheet = readFileSync(new URL('../src/art/' + name + '.png', import.meta.url))
  const width = sheet.readUInt32BE(16)
  const height = sheet.readUInt32BE(20)
  const rectangles = Object.values(frames)
  for (const [i, [x, y, w, h]] of rectangles.entries()) {
    expect(x + w).toBeLessThanOrEqual(width)
    expect(y + h).toBeLessThanOrEqual(height)
    for (const [u, v, a, b] of rectangles.slice(i + 1)) {
      expect(x + w < u || u + a < x || y + h < v || v + b < y).toBe(true)
    }
  }
})

it.each(examples)('keeps $name walkers depth sorted and in stride across the loop', ({ id }) => {
  const world = generate(fixture(id))
  const initial = travelers(world, 0)
  expect(initial.length).toBeGreaterThan(0)
  let previous = initial
  for (let i = 1; i <= FPS * LOOP; i++) {
    const visitors = travelers(world, i / FPS)
    expect(visitors).toHaveLength(initial.length)
    let lastY = -1
    for (const { x, y, outfit } of visitors) {
      expect(y).toBeGreaterThanOrEqual(lastY)
      lastY = y
      expect(
        previous.some((v) => v.outfit === outfit && Math.hypot(v.x - x, v.y - y) <= 2.25),
      ).toBe(true)
    }
    previous = visitors
  }
  expect(previous).toEqual(initial)
})
