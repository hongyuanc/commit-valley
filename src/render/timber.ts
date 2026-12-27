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

export function drawFarm(p: Pen, { at: [x, y], size, crop }: Field, harvest = true) {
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
      if (!harvest) {
        if (crop === 'wheat' && j % 4 === 0) continue
        box(p, a, b - 1, 2, 2, '#46672f')
        box(p, a - 1, b - 2, 2, 1, '#75b93b')
        box(p, a + 1, b - 3, 2, 2, '#b8d950')
        continue
      }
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

export function scarecrow(p: Pen, [x, y]: Point) {
  const coat = '#41718c'
  box(p, x, y - 11, 2, 12, wood[0])
  box(p, x, y - 10, 1, 11, wood[3])
  box(p, x - 6, y - 9, 13, 2, wood[0])
  box(p, x - 6, y - 9, 12, 1, wood[3])
  box(p, x - 4, y - 9, 10, 3, '#2e4051')
  box(p, x - 3, y - 9, 8, 2, coat)
  box(p, x - 1, y - 8, 5, 5, '#2e4051')
  box(p, x - 1, y - 8, 4, 4, coat)
  box(p, x - 1, y - 9, 5, 2, '#c13630')
  box(p, x - 2, y - 11, 5, 2, wood[0])
  box(p, x - 2, y - 12, 4, 2, wood[4])
  box(p, x - 1, y - 11, 1, 1, wood[0])
  box(p, x - 4, y - 13, 10, 2, wood[0])
  box(p, x - 4, y - 13, 9, 1, '#ffdc5d')
  box(p, x - 2, y - 15, 6, 2, wood[0])
  box(p, x - 2, y - 15, 5, 2, '#e8982e')
  box(p, x - 1, y - 16, 3, 1, '#fff482')
}

export function pier(p: Pen, [x, y]: Point, size: number) {
  const a = x + size - 3
  const start = size > 70 ? -23 : -15
  for (let j = -4; j <= 4; j++) {
    for (let i = start; i <= 4; i++) {
      const b = y - Math.round(i / 3) + j
      const u = a + i + Math.round(j / 2)
      if (j === 4) {
        box(p, u, b, 1, 4, '#1d516f75')
        box(p, u, b, 1, 2, wood[0])
      }
      box(p, u, b - 2, 1, 2, wood[(i + 15) % 4 === 0 ? 2 : 3])
      if ((i + 15) % 4 === 1) box(p, u, b - 2, 1, 2, wood[4])
    }
  }
  for (const i of [start + 1, -3])
    for (const j of [-4, 3]) {
      const b = y - Math.round(i / 3) + j
      const u = a + i + Math.round(j / 2)
      box(p, u, b - 4, 3, 7, wood[0])
      box(p, u, b - 4, 2, 6, wood[2])
      box(p, u, b - 4, 3, 1, wood[4])
    }
}
