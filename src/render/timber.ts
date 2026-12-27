import type { Crossing } from '../world/terrain'
import { deck } from '../world/routes'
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

const granite = ['#423449', '#766377', '#aa9391', '#dac6aa', '#fff1ca']

/** Before a seven-day streak, exposed stepping stones or a natural rock
 * span follow the same footpath the finished bridge will occupy. */
function causeway(p: Pen, bridge: Crossing) {
  const gap = bridge.style === 'rope'
  const n = Math.ceil((bridge.to[0] - bridge.from[0]) / 7)
  for (let i = 0; i <= n; i++) {
    const [x, y] = deck(bridge, i / n)
    const h = gap ? 4 + (i % 4) : 2
    oval(p, x, y + h, 5, 3, granite[0])
    oval(p, x, y + 1, 5, h, granite[1])
    oval(p, x, y, 5, 3, granite[3])
    oval(p, x, y, 4, 2, granite[2])
    box(p, x - 3, y - 2, 5, 1, granite[4])
    if (gap) {
      box(p, x - 3, y + 2, 4, 2, '#438047')
      box(p, x - 2, y + 2, 1, 3 + (i % 3), '#74ac45')
    }
  }
}

function stoneRail(p: Pen, bridge: Crossing, near: boolean) {
  const n = bridge.to[0] - bridge.from[0]
  for (let i = 0; i <= n; i++) {
    const [cx, cy] = deck(bridge, i / n)
    const x = cx + (near ? -3 : 3),
      y = cy + (near ? 6 : -6)
    box(p, x, y - 5, 1, 7, granite[i % 7 === 0 ? 1 : 2])
    box(p, x, y - 6, 1, 2, granite[i % 6 === 0 ? 2 : 4])
    box(p, x, y, 1, 2, granite[1])
  }
  for (const u of [0, 0.5, 1]) {
    const [cx, cy] = deck(bridge, u)
    const x = cx + (near ? -3 : 3),
      y = cy + (near ? 6 : -6)
    box(p, x - 2, y - 11, 6, 13, granite[0])
    box(p, x - 2, y - 10, 4, 10, granite[3])
    box(p, x + 1, y - 10, 2, 10, granite[1])
    box(p, x - 2, y - 5, 5, 1, granite[2])
    box(p, x - 3, y - 11, 7, 2, granite[1])
    box(p, x - 3, y - 12, 7, 1, granite[4])
    box(p, x - 1, y - 16, 3, 4, '#9c482f')
    box(p, x - 1, y - 15, 2, 2, '#ffd74b')
  }
}

function railing(p: Pen, bridge: Crossing, near: boolean) {
  if (bridge.surface === 'rock') return
  if (bridge.surface === 'stone') return stoneRail(p, bridge, near)
  const rope = bridge.style === 'rope'
  const length = bridge.to[0] - bridge.from[0]
  const posts = Math.round(length / (rope ? 10 : 8))
  const side = near ? 1 : -1
  const edge = (i: number): Point => {
    const [x, y] = deck(bridge, i)
    return [x - side * 3, y + side * 6]
  }
  for (let j = 0; j < posts; j++) {
    const [x, y] = edge(j / posts),
      [u, v] = edge((j + 1) / posts)
    const h = rope ? 8 : 5
    for (let k = 0; k < (rope ? 2 : 3); k++) {
      line(p, [x, y - h + k], [u, v - h + k], wood[4 - 2 * k])
    }
  }
  for (let j = 0; j <= posts; j++) {
    const [u, v] = edge(j / posts)
    const end = j === 0 || j === posts
    const h = rope ? (end ? 15 : 9) : 7
    const w = end ? 4 : 3
    box(p, u - 1, v - h, w, h + 2, wood[0])
    box(p, u - 1, v - h, w - 1, h + 1, wood[2])
    box(p, u - 1, v - h, w - 1, 1, wood[4])
    if (end) {
      box(p, u - 2, v - h - 1, 5, 2, wood[1])
      box(p, u - 2, v - h - 1, 4, 1, wood[4])
      if (rope) {
        box(p, u - 1, v - 8, w, 2, '#5c4040')
        box(p, u - 1, v - 8, w - 1, 1, '#ebc275')
      }
    }
  }
}

export function drawBridge(p: Pen, bridge: Crossing) {
  const length = bridge.to[0] - bridge.from[0]
  const rope = bridge.style === 'rope'
  if (!rope) {
    const [x, y] = deck(bridge, 0.5)
    oval(p, x + 2, y + 7, Math.round(length / 2), 9, '#12445b66')
  }
  if (bridge.surface === 'rock') return causeway(p, bridge)
  if (bridge.surface === 'stone') {
    for (let i = 0; i <= length; i++) {
      const [x, y] = deck(bridge, i / length)
      const h = Math.round((1 - Math.sin((Math.PI * i) / length)) * 9) + 3
      box(p, x - 3, y + 6, 1, h, granite[i % 7 === 0 ? 0 : 1])
      box(p, x - 3, y + 5 + h, 1, 1, granite[3])
      for (let v = -6; v <= 6; v++) {
        const joint = (i + Math.floor((v + 6) / 3) * 3) % 8 === 0 || v % 3 === 0
        box(p, x - Math.round(v / 2), y + v - 1, 1, 2, granite[joint ? 2 : 3])
      }
    }
    return railing(p, bridge, false)
  }
  // The south edge of each plank projects three pixels toward the left.
  for (let v = -6; v <= 6; v++) {
    for (let u = 0; u <= length; u++) {
      const [x, y] = deck(bridge, u / length)
      const a = x - Math.round(v / 2),
        b = y + v
      if (v === 6) {
        box(p, a, b, 1, rope ? 3 : 4, wood[0])
        box(p, a, b, 1, 2, wood[1])
      }
      const plank = u % 4
      box(p, a, b - 1, 1, 2, plank === 0 ? wood[1] : plank === 1 ? wood[4] : wood[3])
      if (plank === 2 && Math.abs(v) === 4) box(p, a, b - 1, 1, 1, wood[1])
    }
  }
  railing(p, bridge, false)
}

export function frontRail(p: Pen, bridge: Crossing) {
  railing(p, bridge, true)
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
