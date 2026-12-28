import { badge } from './pennants'
import type { Identity } from '../world/identity'
import type { Theme } from '../world/themes'
import type { Point } from '../world/model'
import type { Support } from './plots'
import { deck, span } from '../world/bridges'
import type { Crossing } from '../world/terrain'
import { mix } from '../world/random'
import { box, line, oval, type Pen } from './pixels'

const meadow = {
  granite: ['#443449', '#68596c', '#99808a', '#c2a492', '#e7c89e', '#ffedbf'],
  timber: ['#432b39', '#783936', '#ae572e', '#da7b37', '#f2a04c', '#ffce74'],
}
const materials = {
  meadow,
  sakura: {
    granite: ['#492c45', '#6c4c66', '#996578', '#ba8d88', '#e1b69a', '#ffe8b2'],
    timber: ['#59263a', '#98352d', '#b84e35', '#dd7247', '#e6945a', '#ffc876'],
  },
  neon: {
    granite: ['#100f28', '#292441', '#463e74', '#655993', '#8b8ec2', '#b6c8ed'],
    timber: ['#14152f', '#282340', '#6f4263', '#8e6588', '#a38999', '#ffc86c'],
  },
}
function litRail(p: Pen, bridge: Crossing, side: number, theme: 'sakura' | 'neon') {
  const dim = bridge.surface === 'timber'
  const neon = theme === 'neon'
  const { edge, length } = span(bridge)
  const outline = neon ? '#1a1534' : '#59283b'
  const post = neon ? '#635985' : dim ? '#bf4c35' : '#e03629'
  const light = neon ? (dim ? '#ffae50' : '#39f5ff') : dim ? '#ffb869' : '#ff7961'
  const height = dim ? 5 : 6
  const steps = Math.max(2, Math.round(length / 11))
  for (let i = 2; i <= length - 2; i++) {
    const [x, y] = edge(i, side)
    box(p, x, y - height, 1, 3, outline)
    box(p, x, y - height, 1, 1, light)
    box(p, x, y - height + 1, 1, 1, post)
    if (!dim) box(p, x, y - 1, 1, 1, post)
  }
  for (let j = 0; j <= steps; j++) {
    const end = j === 0 || j === steps
    const [x, y] = edge(2 + Math.round((j * (length - 4)) / steps), side)
    const top = y - height - (end ? 3 : 1)
    box(p, x - 1, top, 3, y - top + 2, outline)
    box(p, x - 1, top + 1, 2, y - top, post)
    box(p, x - 1, top, 2, 1, light)
    if (!end) continue
    box(p, x - 2, y - 1, 5, 3, outline)
    box(p, x - 2, y - 1, 4, 1, neon ? '#8585be' : '#aa7772')
    if (neon) {
      box(p, x - 2, top, 5, 4, outline)
      box(p, x - 1, top + 1, 3, 2, light)
      box(p, x - 1, top + 1, 2, 1, '#ffffd9')
    } else {
      box(p, x - 2, top, 5, 2, outline)
      box(p, x - 1, top - 2, 3, 2, '#874138')
      box(p, x - 1, top - 2, 2, 2, '#ffa741')
      box(p, x, top - 3, 1, 2, '#fff3a4')
    }
  }
}

/** Natural stepping stones before the first wooden crossing. */
function causeway(p: Pen, bridge: Crossing, gap: boolean, theme: Theme) {
  const { granite } = materials[theme]
  const n = Math.ceil(Math.hypot(bridge.to[0] - bridge.from[0], bridge.to[1] - bridge.from[1]) / 6)
  for (let i = 0; i <= n; i++) {
    const [x, y] = deck(bridge, i / n)
    const h = gap ? 4 + (i % 4) : 2
    oval(p, x, y + h, 5, 3, granite[0])
    oval(p, x, y + 1, 5, h, granite[1])
    oval(p, x, y, 5, 3, granite[3])
    oval(p, x, y, 4, 2, granite[2])
    box(p, x - 3, y - 2, 5, 1, granite[4])
    if (gap && theme !== 'neon') {
      box(p, x - 3, y + 2, 4, 2, '#438047')
      box(p, x - 2, y + 2, 1, 3 + (i % 3), '#74ac45')
    }
  }
}

function masonry(p: Pen, bridge: Crossing, side: number) {
  const { granite } = meadow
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

function railing(p: Pen, bridge: Crossing, side: number, theme: Theme) {
  const { timber } = meadow
  if (bridge.surface === 'rock') return
  if (theme !== 'meadow') return litRail(p, bridge, side, theme)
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

/** Fan the road out to both bridge posts. Work in ground coordinates
 * so the verge meets even the slanted ends of the foreground spans. */
export function abutment(p: Pen, bridge: Crossing, theme: Theme, end: Point, solid: Support) {
  if (bridge.surface === 'rock') return
  const [a, b] = end
  const [u, v] = a === bridge.from[0] ? bridge.to : bridge.from
  const length = Math.hypot(u - a, 2 * (v - b))
  const dx = (u - a) / length,
    dy = (2 * (v - b)) / length
  const stone = bridge.surface === 'stone'
  const colors = stone ? materials[theme].granite : materials[theme].timber
  for (let i = -14; i <= 14; i++)
    for (let j = -7; j <= 7; j++) {
      const along = Math.round(i * dx + 2 * j * dy)
      const side = Math.round(2 * j * dx - i * dy)
      const rim = Math.abs(side) + Math.max(0, -along - 2)
      if (along > 4 || along < -7 || rim > 12 || !solid(a + i, b + j)) continue
      const cap = rim >= 10
      const joint = stone
        ? along === -4 || (side + (along > -4 ? 3 : 0)) % 7 === 0
        : along % 3 === 0
      const tone = cap ? (rim === 12 ? 1 : side < 0 ? 4 : 3) : joint ? 2 : stone ? 4 : 3
      box(p, a + i, b + j, 1, 1, colors[tone])
    }
  // The front pier sinks into the bank. Turn the last few stones back
  // along the shore so the vertical cut under the railing isn't exposed.
  const { edge, length: run } = span(bridge)
  const [x, y] = edge(a === bridge.from[0] ? 0 : run, 1)
  const outward = Math.sign(a - u)
  p.save()
  p.globalCompositeOperation = 'source-atop'
  for (let i = -4; i <= 6; i++) {
    const q = x + outward * i
    const base = y + (stone ? 6 : 4) - Math.floor(Math.max(0, i) / 2)
    const h = Math.max(1, (stone ? 6 : 4) - Math.abs(i - 1))
    box(p, q, base + 1, 1, 2, theme === 'neon' ? '#120e2cb0' : '#26284575')
    box(p, q, base - h, 1, h + 1, colors[0])
    box(p, q, base - h, 1, h, colors[i === 6 ? 1 : i >= 1 ? 3 : 2])
    if (stone && h >= 4) box(p, q, base - 2, 1, 1, colors[1])
    box(p, q, base - h, 1, 1, colors[5])
  }
  p.restore()
}

export function drawBridge(
  p: Pen,
  bridge: Crossing,
  theme: Theme = 'meadow',
  gap = bridge.style === 'rope',
  heraldry?: Identity,
) {
  const { granite, timber } = materials[theme]
  if (bridge.surface === 'rock') return causeway(p, bridge, gap, theme)
  const { skew, length, column, left, right, edge } = span(bridge)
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
      const depth = stone ? Math.min(3 + arch, 6 + Math.min(u, length - u)) : 4
      box(p, x, bottom, 1, depth, stone ? granite[1] : timber[1])
      box(p, x, bottom + depth, 1, 1, stone ? granite[0] : timber[0])
      if (stone) {
        if (depth >= 6) {
          box(p, x, bottom + 2, 1, depth - 4, granite[2])
          box(p, x, bottom + depth - 3, 1, 1, granite[1])
        }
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
  railing(p, bridge, -1, theme)
  // The same livery on both banks marks a route through the village.
  if (heraldry && stone) {
    for (const i of [3, length - 3]) {
      const [x, y] = edge(i, -1)
      const d = i === 3 ? 1 : -1
      const [dark, light] = theme === 'neon' ? ['#32275f', '#36e6eb'] : heraldry.dyes
      box(p, x - 1, y - 24, 3, 16, granite[0])
      box(p, x, y - 24, 1, 15, granite[4])
      box(p, x - 1, y - 25, 3, 2, granite[5])
      for (let j = 1; j <= 10; j++) {
        const h = 12 - Math.floor(Math.abs(j - 5) / 2)
        box(p, x + d * j, y - 23, 1, h, granite[0])
        if (j > 1 && j < 10) box(p, x + d * j, y - 22, 1, h - 2, j < 4 ? light : dark)
        box(p, x + d * j, y - 23, 1, 1, theme === 'neon' ? light : '#ffcc60')
      }
      badge(p, x + 5 * d, y - 18, heraldry.emblem, theme === 'neon' ? light : '#fff3a9')
    }
  }
}

/** The near edge occludes the feet of walkers, behind any downhill roof. */
export function frontRail(p: Pen, bridge: Crossing, theme: Theme = 'meadow') {
  railing(p, bridge, 1, theme)
}
