import { deck, span } from '../world/bridges'
import type { Crossing } from '../world/terrain'
import { mix } from '../world/random'
import { box, line, oval, type Pen } from './pixels'

const granite = ['#443449', '#68596c', '#99808a', '#c2a492', '#e7c89e', '#ffedbf']
const timber = ['#432b39', '#783936', '#ae572e', '#da7b37', '#f2a04c', '#ffce74']

/** Natural stepping stones before the first wooden crossing. */
function causeway(p: Pen, bridge: Crossing, gap: boolean) {
  const n = Math.ceil(Math.hypot(bridge.to[0] - bridge.from[0], bridge.to[1] - bridge.from[1]) / 6)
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

function masonry(p: Pen, bridge: Crossing, side: number) {
  const { edge, length } = span(bridge)
  for (let i = 2; i <= length - 2; i++) {
    const [x, y] = edge(i, side)
    box(p, x, y - 4, 1, 6, granite[0])
    box(p, x, y - 3, 1, 4, i % 8 === 0 ? granite[2] : granite[3])
    box(p, x, y - 4, 1, 2, i % 8 === 0 ? granite[3] : granite[5])
    box(p, x, y, 1, 1, granite[2])
  }
  for (const i of [3, length - 3]) {
    const [x, y] = edge(i, side)
    box(p, x - 2, y - 8, 5, 10, granite[0])
    box(p, x - 1, y - 7, 3, 8, granite[4])
    box(p, x + 1, y - 7, 1, 8, granite[2])
    box(p, x - 3, y - 8, 7, 3, granite[1])
    box(p, x - 2, y - 9, 5, 2, granite[5])
    box(p, x - 2, y - 1, 5, 2, granite[1])
    box(p, x - 2, y - 1, 3, 1, granite[3])
  }
}

function railing(p: Pen, bridge: Crossing, side: number) {
  if (bridge.surface === 'rock') return
  if (bridge.surface === 'stone') return masonry(p, bridge, side)
  const { edge, length } = span(bridge)
  const rope = bridge.style === 'rope'
  const count = Math.max(2, Math.round(length / (rope ? 13 : 11)))
  const height = rope ? 7 : 5
  const offset = (i: number) => Math.round(2 + ((length - 4) * i) / count)
  for (let i = 0; i < count; i++) {
    const [x, y] = edge(offset(i), side),
      [u, v] = edge(offset(i + 1), side)
    for (let k = 2; k >= 0; k--) {
      const color = timber[[5, 2, 0][k]]
      const top = y - height + k,
        end = v - height + k
      if (rope) {
        const midX = Math.round((x + u) / 2),
          midY = Math.round((top + end) / 2) + 1
        line(p, [x, top], [midX, midY], color)
        line(p, [midX, midY], [u, end], color)
      } else line(p, [x, top], [u, end], color)
    }
  }
  for (let i = 0; i <= count; i++) {
    const [x, y] = edge(offset(i), side)
    const end = i === 0 || i === count
    const h = height + (end ? 4 : 2)
    const w = end ? 4 : 3
    box(p, x - 1, y - h, w, h + 2, timber[0])
    box(p, x - 1, y - h + 1, w - 1, h - 1, timber[2])
    box(p, x - 1, y - h + 1, 1, h - 1, timber[3])
    box(p, x - 1, y - h, w - 1, 1, timber[5])
    if (end) {
      box(p, x - 2, y - h, 5, 2, timber[1])
      box(p, x - 2, y - h, 4, 1, timber[5])
      if (rope) {
        box(p, x - 1, y - height, 4, 2, timber[1])
        box(p, x - 1, y - height, 3, 1, '#f8dc92')
      }
    }
  }
}

export function drawBridge(p: Pen, bridge: Crossing, gap = bridge.style === 'rope') {
  if (bridge.surface === 'rock') return causeway(p, bridge, gap)
  const { skew, length, column, left, right } = span(bridge)
  const stone = bridge.surface === 'stone'
  const x0 = bridge.from[0]
  if (!gap) {
    // Clip a ribbon of shade to the stream instead of darkening the sky.
    p.save()
    p.globalCompositeOperation = 'source-atop'
    for (let i = 3; i <= length - 3; i++) {
      const [x, y] = deck(bridge, i / length)
      box(p, x + 2, y + 5, 1, 10, '#19507155')
    }
    p.restore()
  }
  for (let x = left; x <= right; x++) {
    const { top, bottom, start, end } = column(x)
    const u = x - x0 - skew
    if (u >= 0 && u <= length) {
      const arch = stone ? Math.round(9 * (1 - Math.sin((Math.PI * u) / length))) : 0
      const depth = stone ? 3 + arch : 4
      box(p, x, bottom, 1, depth, stone ? granite[1] : timber[1])
      box(p, x, bottom + depth, 1, 1, stone ? granite[0] : timber[0])
      if (stone) {
        box(p, x, bottom + depth - 1, 1, 1, u % 7 === 0 ? granite[1] : granite[3])
        if (u % 7 === 0) box(p, x, bottom + 1, 1, depth - 2, granite[0])
      } else box(p, x, bottom + 1, 1, 1, timber[3])
    }
    for (let y = top; y <= bottom; y++) {
      const v = mix(start, end, (y - top) / Math.max(1, bottom - top))
      const i = Math.round(x - x0 - v * skew)
      const row = Math.floor((v + 1) * 2)
      if (stone) {
        const joint = (i + (row % 2) * 4) % 9 === 0
        box(p, x, y, 1, 1, granite[joint ? 3 : (i + row * 2) % 13 === 1 ? 5 : 4])
      } else {
        const seam = i % 5
        const nail = seam === 3 && Math.abs(Math.abs(v) - 0.68) < 0.09
        box(p, x, y, 1, 1, timber[nail || seam === 0 ? 1 : seam === 1 ? 5 : seam === 4 ? 3 : 4])
      }
    }
  }
  railing(p, bridge, -1)
}

/** The near edge occludes the feet of walkers, behind any downhill roof. */
export function frontRail(p: Pen, bridge: Crossing) {
  railing(p, bridge, 1)
}
