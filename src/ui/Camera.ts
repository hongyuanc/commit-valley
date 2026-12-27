export interface Camera {
  x: number
  y: number
  zoom: number
}
export const home: Camera = { x: 0, y: 0, zoom: 1 }
export interface Size {
  width: number
  height: number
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
  const zoom = clamp(camera.zoom * change, minZoom, maxZoom)
  const ratio = zoom / camera.zoom
  return move({ zoom, x: x + (camera.x - x) * ratio, y: y + (camera.y - y) * ratio }, 0, 0, size)
}
