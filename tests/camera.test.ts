import { it, expect } from 'vitest'
import { align, pixelView, step, home, move, zoomAt, maxZoom, minZoom } from '../src/ui/Camera'

const size = { width: 1120, height: 604 }
it('keeps the pixel under the cursor fixed across a wheel zoom', () => {
  const start = move(home, 28, -36, size)
  const end = zoomAt(start, 1.5, size, 200, 20)
  expect((200 - end.x) / end.zoom).toBe(200 - start.x)
  expect((20 - end.y) / end.zoom).toBe(20 - start.y)
  expect(zoomAt(end, 1 / 1.5, size, 200, 20)).toEqual(start)
})
it('keeps the valley within reach', () => {
  const camera = move(zoomAt(home, 20, size), 50000, -50000, size)
  expect(camera.zoom).toBe(maxZoom)
  expect(camera.x).toBeLessThan((size.width * maxZoom) / 2)
  expect(camera.y).toBeGreaterThan((-size.height * maxZoom) / 2)
  expect(zoomAt(camera, 0.001, size).zoom).toBe(minZoom)
})

it.each([
  [686, 2],
  [390, 3],
  [980, 2],
  [1440, 1],
  [1440, 2],
  [1580, 1.5],
  [1280, 1.25],
  [430, 2.625],
])('matches the device grid for %i CSS pixels at %f density', (width, density) => {
  const frame = pixelView(width / 560, density)
  const base = (frame.width * density) / 560
  expect(base).toBeCloseTo(Math.floor((width * density) / 560))
  expect(frame.native * base).toBeCloseTo(1)
  const origin = 107.40625
  for (const zoom of frame.stops) {
    const position = align((width - frame.width * zoom) / 2, origin, density) + origin
    expect(position).toBe(Math.round(position))
    expect(position * density).toBeCloseTo(Math.round(position * density))
    expect(zoom * base).toBeCloseTo(Math.round(zoom * base))
    expect((frame.height * zoom * density) / 302).toBeCloseTo(zoom * base)
  }
})
it('fits a tiny viewport and still offers literal native size and whole zoom steps', () => {
  const frame = pixelView(320 / 560, 1)
  expect(frame.width).toBe(320)
  expect(step(frame.stops, 1, -1)).toBe(0.75)
  expect(step(frame.stops, 1, 1)).toBe(frame.native)
  expect(step(frame.stops, frame.native, 1)).toBe(2 * frame.native)
  expect(zoomAt(home, 1.8, frame).zoom).toBe(frame.native)
})
