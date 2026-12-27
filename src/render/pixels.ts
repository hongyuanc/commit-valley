import { HEIGHT, WIDTH, type Point } from '../world/model'

export type Pen = CanvasRenderingContext2D

export function surface(width = WIDTH, height = HEIGHT, readback = false): Pen {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const pen = canvas.getContext('2d', { willReadFrequently: readback })!
  pen.imageSmoothingEnabled = false
  return pen
}

export function box(pen: Pen, x: number, y: number, w: number, h: number, color: string) {
  pen.fillStyle = color
  pen.fillRect(Math.round(x), Math.round(y), w, h)
}

export function oval(pen: Pen, x: number, y: number, rx: number, ry: number, color: string) {
  pen.fillStyle = color
  for (let v = -ry; v <= ry; v++) {
    const w = Math.round(rx * Math.sqrt(1 - (v * v) / (ry + 0.4) ** 2))
    pen.fillRect(Math.round(x) - w, Math.round(y) + v, 2 * w + 1, 1)
  }
}

export function line(pen: Pen, [x, y]: Point, [u, v]: Point, color: string) {
  pen.fillStyle = color
  const n = Math.max(1, Math.abs(x - u), Math.abs(y - v))
  for (let i = 0; i <= n; i++)
    pen.fillRect(Math.round(x + (i * (u - x)) / n), Math.round(y + (i * (v - y)) / n), 1, 1)
}
