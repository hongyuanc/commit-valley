import type { Field, Point } from '../world/model'
import { random } from '../world/random'
import { box, line, oval, type Pen } from './pixels'

const wood = ['#533440', '#824738', '#b56534', '#e69646', '#ffcf72']

export function rail(p: Pen, [x, y]: Point, [u, v]: Point) {
  const steps = Math.max(1, Math.floor(Math.abs(u - x) / 7))
  for (let i = 0; i < 3; i++) line(p, [x, y - 4 + i], [u, v - 4 + i], wood[[4, 2, 0][i]])
  for (let i = 0; i <= steps; i++) {
    const a = x + ((u - x) * i) / steps,
      b = y + ((v - y) * i) / steps
    box(p, a - 1, b - 6, 3, 7, wood[0])
    box(p, a - 1, b - 6, 2, 6, wood[2])
    box(p, a - 1, b - 6, 2, 1, wood[4])
  }
}

export function drawFarm(p: Pen, { at: [x, y], size, crop }: Field) {
  const rng = random(x * 175 + y)
  const cols =
    crop === 'wheat'
      ? ['#b65a24', '#e69324', '#ffc037', '#ffed74']
      : crop === 'greens'
        ? ['#396137', '#669334', '#8cc737', '#d1eb57']
        : ['#9e472e', '#d3631e', '#ff8930', '#ffbf48']
  const r = size
  for (let i = -r; i <= r; i++)
    for (let j = -r; j <= r; j++) {
      const a = x + i - j,
        b = y + Math.floor((i + j) / 2)
      box(p, a, b, 1, 2, '#784130')
      box(p, a, b - 1, 1, 2, (i + r) % 4 === 0 ? '#9e4c2b' : '#c97938')
    }
  for (let i = -r + 2; i <= r - 1; i += 4)
    for (let j = -r + 1; j <= r; j += crop === 'wheat' ? 2 : 4) {
      const a = x + i - j,
        b = y + Math.floor((i + j) / 2)
      const h = rng.int(2, 4)
      if (crop === 'wheat') {
        box(p, a, b - h, 2, h, cols[0])
        box(p, a, b - h - 1, 2, h, cols[1])
        box(p, a, b - h - 1, 1, h - 1, cols[2])
        box(p, a, b - h - 1, 1, 1, cols[3])
      } else {
        oval(p, a, b - 1, 2, 1, cols[0])
        box(p, a - 1, b - 2, 3, 2, cols[1])
        box(p, a - 1, b - 3, 2, 2, cols[2])
        box(p, a, b - 3, 1, 1, cols[3])
        box(p, a + 1, b - 2, 1, 1, cols[1])
        if (crop === 'pumpkins') box(p, a, b - 4, 1, 1, '#63933a')
      }
    }
  rail(p, [x - 2 * r, y], [x, y + r])
}

export function drawBridge(p: Pen, [x, y]: Point) {
  oval(p, x + 1, y + 3, 20, 8, '#12445b66')
  for (let i = -20; i <= 20; i++) {
    const lift = Math.round(4 * (1 - (i / 20) ** 2))
    const b = y + Math.round(i / 4) - lift
    box(p, x + i, b - 5, 1, 14, wood[0])
    box(p, x + i, b - 6, 1, 12, wood[i % 3 === 0 ? 1 : i % 2 === 0 ? 3 : 2])
    if (i % 3 === 1 || i % 3 === -2) box(p, x + i, b - 6, 1, 11, wood[4])
    box(p, x + i, b + 5, 1, 1, wood[1])
  }
  for (const edge of [-5, 6]) {
    rail(p, [x - 20, y - 5 + edge], [x, y - 4 + edge])
    rail(p, [x, y - 4 + edge], [x + 20, y + 5 + edge])
  }
}

export function pier(p: Pen, [x, y]: Point, size: number) {
  const a = x + size - 3
  for (let i = -15; i <= 4; i++) {
    const b = y - Math.round(i / 3)
    box(p, a + i, b - 2, 1, 9, '#1d516f75')
    box(p, a + i, b - 3, 1, 8, wood[0])
    box(p, a + i, b - 4, 1, 7, wood[(i + 15) % 3 === 0 ? 2 : 3])
    if (i % 3 === 0) box(p, a + i, b - 4, 1, 7, wood[4])
  }
  for (const i of [-14, -3])
    for (const j of [-4, 3]) {
      const b = y - Math.round(i / 3) + j
      box(p, a + i, b - 3, 3, 6, wood[0])
      box(p, a + i, b - 3, 2, 5, wood[2])
      box(p, a + i, b - 3, 3, 1, wood[4])
    }
}
