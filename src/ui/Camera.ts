import { WIDTH, HEIGHT } from '../world/model'

export interface Camera {
  x: number
  y: number
  zoom: number
}
export const home: Camera = { x: 0, y: 0, zoom: 1 }
export interface Size {
  width: number
  height: number
  stops?: number[]
}
export const minZoom = 0.75
export const maxZoom = 4

export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))

export function move(camera: Camera, dx: number, dy: number, size: Size): Camera {
  const { x, y, zoom } = camera
  // Leave part of the scene in reach even at the edge of a long drag.
  const mx = size.width * zoom * 0.42
  const my = size.height * zoom * 0.39
  return { zoom, x: clamp(x + dx, -mx, mx), y: clamp(y + dy, -my, my) }
}

export function zoomAt(camera: Camera, change: number, size: Size, x = 0, y = 0) {
  const target = camera.zoom * change
  const zoom = size.stops
    ? size.stops.reduce((best, z) => (Math.abs(z - target) < Math.abs(best - target) ? z : best))
    : clamp(target, minZoom, maxZoom)
  const ratio = zoom / camera.zoom
  return move({ zoom, x: x + (camera.x - x) * ratio, y: y + (camera.y - y) * ratio }, 0, 0, size)
}

/** CSS sizes can be fractional. Size the canvas and position its origin in
 * device pixels first, then convert back to CSS units for the hit areas.
 * Only an overview smaller than the native frame needs to drop samples. */
export function pixelView(limit: number, density: number) {
  const available = Math.max(0.01, limit * density)
  const scale = available < 1 ? available : Math.floor(available + 1e-6)
  const fit = scale / density
  const largest = Math.max(3, Math.floor(scale * maxZoom))
  const stops = Array.from({ length: largest }, (_, i) => (i + 1) / scale)
  if (scale < 1) stops.unshift(minZoom, 1)
  return { width: WIDTH * fit, height: HEIGHT * fit, native: 1 / scale, stops }
}

export function step(stops: number[], zoom: number, direction: 1 | -1) {
  return direction === 1
    ? (stops.find((z) => z > zoom) ?? stops.at(-1)!)
    : (stops.findLast((z) => z < zoom) ?? stops[0])
}

// Browsers snap layout boxes to CSS pixels before applying device scaling.
// Pick the nearest origin which is integral in both coordinate systems.
export function align(value: number, origin: number, density: number) {
  let unit = 1
  for (let i = 1; i <= 10; i++) {
    if (Math.abs(Math.round(i * density) - i * density) < 1e-5) {
      unit = i
      break
    }
  }
  return Math.round((origin + value) / unit) * unit - origin
}
