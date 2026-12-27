import { it, expect } from 'vitest'
import { home, move, zoomAt, maxZoom, minZoom } from '../src/ui/Camera'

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
