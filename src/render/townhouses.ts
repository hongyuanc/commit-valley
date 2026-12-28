import { houses, type Frame } from '../art/architecture'
import { entrance } from '../art/entrances'
import { frames, type Sprite } from '../art/atlas'
import type { Theme } from '../world/themes'
import { colorsFor } from './colors'
import { box, line, oval, surface, type Pen } from './pixels'
import { gable } from './roofs'

const wood = ['#362036', '#633035', '#91402b', '#c1612f', '#f69943', '#ffe294']
const lime = ['#49263a', '#714051', '#a06562', '#ca9076', '#f8c78a', '#ffe6ae', '#fff7d3']
const red = ['#461f38', '#7f2437', '#b52c25', '#e45123', '#ff9233', '#ffdc70']
const moss = ['#2e2139', '#204146', '#36593c', '#608036', '#96b73d', '#dfec72']

function casement(p: Pen, x: number, y: number, flowers = false) {
  box(p, x - 2, y - 5, 5, 6, wood[0])
  box(p, x - 1, y - 6, 3, 7, wood[0])
  box(p, x - 1, y - 5, 3, 5, '#ef7625')
  for (const i of [-1, 1]) {
    box(p, x + i, y - 4, 1, 4, '#ffcb48')
    box(p, x + i, y - 4, 1, 2, '#fffad0')
  }
  box(p, x - 1, y - 3, 3, 1, wood[2])
  box(p, x - 3, y, 7, 2, wood[1])
  box(p, x - 2, y, 5, 1, wood[4])
  if (flowers) {
    box(p, x - 3, y - 1, 7, 2, moss[2])
    box(p, x - 2, y - 2, 3, 2, moss[4])
    box(p, x + 1, y - 1, 2, 1, '#ff6b51')
    box(p, x - 1, y - 2, 1, 1, '#fff1ba')
  }
}

function frontDoor(p: Pen, x: number, frame: Frame) {
  for (let i = -4; i <= 4; i++) {
    const sill = -frame.rise(x + i)
    const h = 7 + Math.round(Math.sqrt(16 - i * i)) - Math.round(i / 3)
    box(p, x + i, sill - h, 1, h, wood[0])
    box(p, x + i, sill - h + 1, 1, Math.abs(i) === 4 ? h - 2 : 1, lime[5])
    if (Math.abs(i) < 3) {
      box(p, x + i, sill - h + 3, 1, h - 4, wood[i % 2 ? 2 : 3])
      box(p, x + i, sill - h + 3, 1, 1, wood[4])
      if (i < 0) box(p, x + i, sill - 3, 1, 1, wood[1])
    }
  }
  box(p, x + 1, -frame.rise(x) - 5, 1, 2, wood[5])
}

function flue(p: Pen, x: number, y: number) {
  box(p, x - 2, y + 1, 5, 12, lime[0])
  box(p, x - 1, y + 2, 3, 9, lime[2])
  box(p, x - 1, y + 2, 1, 9, lime[5])
  for (const i of [4, 7, 10]) box(p, x - 1, y + i, 2, 1, lime[3])
  box(p, x - 3, y, 7, 3, lime[0])
  box(p, x - 2, y + 1, 4, 1, lime[5])
}

// A projecting clock bay with its own hip roof, side window and pennant.
function belfry(p: Pen, roof: string[], sun: number) {
  for (let u = -7; u <= 7; u++) {
    const x = 4 + u,
      rise = Math.floor(Math.abs(u) / 2)
    const v = -35 - rise
    const lit = u * sun > 0
    box(p, x, v, 1, 21, wood[0])
    if (u && Math.abs(u) < 7) {
      box(p, x, v + 2, 1, 13, lime[lit ? 5 : 2])
      box(p, x, v + 13, 1, 2, wood[1])
      box(p, x, v + 14, 1, 1, wood[lit ? 4 : 2])
      box(p, x, v + 15, 1, 5, roof[lit ? 3 : 2])
      box(p, x, v + 17, 1, 1, roof[lit ? 4 : 3])
      box(p, x, v + 19, 1, 1, wood[lit ? 5 : 3])
    }
  }
  casement(p, 8, -27)
  for (let u = -4; u <= 4; u++) {
    const v = -30 + Math.floor(u / 2)
    for (let j = -5; j <= 5; j++) {
      const d = u * u * 1.6 + j * j
      if (d <= 27) box(p, u, v + j, 1, 1, d > 16 ? wood[1] : d > 10 ? wood[4] : lime[6])
    }
  }
  box(p, 0, -32, 1, 3, wood[0])
  box(p, 1, -30, 1, 1, wood[0])
  for (let u = -9; u <= 9; u++) {
    const v = -51 + Math.round(Math.abs(u) * 1.25)
    const end = -35 - Math.floor(Math.abs(u) / 2)
    box(p, 4 + u, v, 1, end - v + 2, roof[0])
    for (let y = v + 2; y < end; y++) {
      const shade = u === 0 ? 5 : (u * sun > 0 ? 4 : 2) - Number((end - y) % 4 === 0)
      box(p, 4 + u, y, 1, 1, roof[shade])
    }
    box(p, 4 + u, end, 1, 1, wood[4])
  }
  box(p, 3, -56, 2, 8, wood[0])
  box(p, 3, -57, 2, 2, wood[4])
  for (let i = 0; i < 11; i++) {
    const v = -55 + Math.floor(i / 4)
    box(p, 5 + i, v, 1, 4, red[0])
    box(p, 5 + i, v + 1, 1, 2, red[i < 4 ? 3 : 2])
  }
}

export function drawHouse(p: Pen, kind: Sprite, region: number, sun: number, gilded: boolean) {
  const frame = houses[kind]
  if (!frame) return
  const { width: r, corner, height: h, pitch, rise } = frame
  const hall = kind === 'hall',
    inn = kind === 'inn'
  const roof = hall
    ? [
        '#261a37',
        ...colorsFor(region).slate.map((c) => '#' + c.toString(16).padStart(6, '0')),
        '#b8e7f5',
      ]
    : inn
      ? gilded
        ? ['#4c2334', '#983025', '#cd5215', '#f98810', '#ffbe28', '#ffed76']
        : red
      : moss
  const front = lime[sun < 0 ? 5 : 3]
  const mid = (corner - r) / 2
  const peak = -rise(mid) - h - pitch
  for (let u = -r; u <= r; u++) {
    const v = -rise(u)
    const lit = (u - corner) * sun > 0
    const post =
      [corner, mid, -6, corner + 2].includes(u) || Math.abs(u) === r || Math.abs(u) === r - 2
    box(p, u, v - h - 2, 1, h + 2, wood[0])
    if (post) {
      if (Math.abs(u) !== r && u !== corner) box(p, u, v - h, 1, h - 2, wood[lit ? 2 : 1])
      continue
    }
    box(p, u, v - h, 1, h - 1, lime[lit ? 5 : 3])
    box(p, u, v - 3, 1, 2, lime[lit ? 3 : 1])
    box(p, u, v - 3, 1, 1, lime[lit ? 4 : 2])
    if (hall || inn) {
      box(p, u, v - 12, 1, 3, wood[1])
      box(p, u, v - 12, 1, 1, wood[lit ? 4 : 2])
    }
    box(p, u, v - h, 1, 4, wood[1])
    box(p, u, v - h + 2, 1, 1, wood[lit ? 4 : 2])
  }
  // Sloping knee braces on each face support the overhanging floor.
  for (const end of [-r, r]) {
    const sign = Math.sign(end)
    const v = -rise(end)
    for (const i of [0, 1])
      line(p, [end - 2 * sign, v - 4 + i], [end - 8 * sign, v - 10 + i], wood[i ? 1 : 2])
  }
  const span = corner - mid + 2
  gable(p, mid, peak, span, pitch, r - corner, roof, front, sun)
  for (let u = -span + 2; u <= span - 2; u++) {
    const y = peak + pitch + Math.floor(u / 2)
    box(p, mid + u, y, 1, 2, wood[1])
    if (u % 5 === 0)
      box(
        p,
        mid + u,
        y - pitch + Math.round((Math.abs(u) * pitch) / span) + 3,
        1,
        Math.max(1, pitch - Math.round((Math.abs(u) * pitch) / span) - 2),
        wood[1],
      )
  }
  const west = Math.round((-r - 5) / 2)
  casement(p, west, -rise(west) - 4, true)
  const side = Math.round((corner + r) / 2)
  casement(p, side, -rise(side) - 4)
  if (hall) {
    for (const u of [west, side + 2]) casement(p, u, -rise(u) - 14, true)
    for (const u of [-18, -10]) line(p, [u, -rise(u) - 13], [u + 5, -rise(u + 5) - 21], wood[1])
    casement(p, mid, peak + pitch - 1)
    belfry(p, roof, sun)
    for (const x of [-5, 5]) {
      const v = -rise(x)
      box(p, x - 1, v - 13, 2, 12, wood[1])
      box(p, x - 1, v - 12, 1, 10, wood[3])
      box(p, x - 1, v - 3, 2, 2, lime[2])
    }
  } else {
    casement(p, mid, peak + pitch + 1)
    if (inn) {
      gable(p, 9, -32, 5, 5, 4, roof, lime[4], sun)
      casement(p, 9, -24)
      flue(p, -1, -42)
      // An ale sign projects beyond the long side of the inn.
      box(p, 16, -22, 7, 2, wood[0])
      box(p, 20, -21, 1, 4, wood[1])
      oval(p, 20, -16, 3, 3, wood[0])
      oval(p, 20, -16, 2, 2, wood[3])
      box(p, 19, -17, 2, 3, wood[5])
    } else {
      flue(p, kind === 'gables' ? 7 : 8, -frames[kind][3])
      if (kind === 'gables') {
        for (let i = 0; i < 8; i++) {
          const u = -14 + (i % 3)
          const v = -24 + i
          box(p, u, v, 3, 2, moss[1])
          box(p, u, v, 2, 1, moss[i % 2 ? 3 : 4])
        }
      } else {
        for (const x of [-12, -4]) box(p, x, -rise(x) - 14, 1, 11, wood[2])
        box(p, 10, -9, 8, 3, wood[1])
        box(p, 10, -9, 8, 1, wood[3])
      }
    }
  }
  frontDoor(p, entrance(kind, 'meadow')!.dx, frame)
}

const sprites = new Map<string, HTMLCanvasElement>()

export function townhouse(
  kind: Sprite,
  theme: Theme,
  region = 2,
  mirrored = false,
  gilded = false,
) {
  const frame = houses[kind]
  if (theme !== 'meadow' || !frame) return
  const key = [kind, region % 4, mirrored, gilded].join(':')
  const ready = sprites.get(key)
  if (ready) return ready
  const [, , w, h] = frames[kind]
  const p = surface(w, h)
  p.translate(Math.floor(w / 2), h)
  drawHouse(p, kind, region, mirrored ? 1 : -1, gilded)
  sprites.set(key, p.canvas)
  return p.canvas
}
