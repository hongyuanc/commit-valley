import type { World } from '../world/model'
import { box, line, oval, type Pen } from './pixels'
import type { Plot } from './plots'
import { badge } from './pennants'

// Dark outline, reflected light, half tones, sunlit face and edge light.
const stone = {
  meadow: ['#38253b', '#704359', '#996675', '#bf8980', '#e5b187', '#ffdda2', '#fff4c9'],
  sakura: ['#381e3c', '#802841', '#b23837', '#de5735', '#fc9152', '#ffe2ae', '#fffce1'],
  neon: ['#161331', '#29204a', '#433572', '#635496', '#8a82c9', '#b3b5f9', '#e3f7ff'],
}
const slate = ['#241b3a', '#272851', '#364779', '#466ba6', '#6ca4d6', '#b4e5fa']
const jade = ['#261b3c', '#17384e', '#126266', '#269489', '#58dcbb', '#c1ffe2']
const cobalt = ['#120e30', '#26215e', '#2542af', '#178ae8', '#55eaff', '#ddffff']
const honey = ['#5a2437', '#a03627', '#db5820', '#ff9429', '#ffd455', '#fff6ae']
const brass = ['#542636', '#ab5427', '#e48a27', '#ffc335', '#ffe67c', '#fff9cc']
const plasma = ['#371649', '#931e70', '#f2429b', '#ff86bf', '#ffddff', '#ffffff']

export function materials(p: Pen, { theme, mirrored, land, identity }: World, cathedral: boolean) {
  const roof =
    theme === 'neon'
      ? cobalt
      : theme === 'sakura'
        ? jade
        : cathedral || land.kind === 'town'
          ? honey
          : slate
  return {
    p,
    identity,
    theme,
    roof,
    wall: stone[theme],
    gold: theme === 'neon' ? plasma : brass,
    sun: mirrored ? 1 : -1,
  }
}
type Art = ReturnType<typeof materials>

// The centre face stays wide enough for the clock. The two returns step
// away at 2:1, continuing through the stone bands and the overhanging eaves.
function bevel(u: number, r: number) {
  return Math.floor(Math.max(0, Math.abs(u) - Math.floor(r * 0.48)) / 2)
}

function light(u: number, r: number, sun: number) {
  return u * sun > r * 0.48 ? 5 : u * sun < -r * 0.48 ? 2 : u * sun < 0 ? 3 : 4
}

function pier(a: Art, x: number, base: number, high: number, tone: number) {
  const { p, wall, sun } = a
  for (let y = high; y <= base; y++) {
    const j = base - y
    const t = j < 2 ? 0 : j === 2 ? 2 : j === 3 ? 5 : j % 7 === 5 ? 1 : tone
    box(p, x - 1, y, 3, 1, wall[t === 0 ? 0 : 1])
    box(p, x, y, 1, 1, wall[t])
    if (t > 1) box(p, x + sun, y, 1, 1, wall[Math.min(6, t + 1)])
  }
}

export function lancet({ p, wall, theme, roof, sun }: Art, x: number, y: number, h = 9) {
  if (theme === 'neon') {
    box(p, x - 2, y, 5, h + 1, wall[0])
    box(p, x - 1, y + 1, 3, h - 2, roof[3])
    box(p, x - 1, y + 2, 2, h - 4, roof[4])
    for (let j = 3; j < h; j += 3) box(p, x - 2, y + j, 5, 1, wall[1])
    return
  }
  box(p, x - 2, y + 2, 5, h - 1, wall[1])
  box(p, x - 1, y + 1, 3, h - 1, wall[0])
  box(p, x, y, 1, 2, wall[0])
  box(p, x - 1, y + 3, 2, h - 4, '#ff9931')
  box(p, x, y + 2, 1, h - 4, '#fff3a5')
  box(p, x - 1, y + 5, 3, 1, roof[1])
  box(p, x + 2 * sun, y + 2, 1, h - 2, wall[5])
  box(p, x - 3, y + h, 7, 2, wall[1])
  box(p, x - 2, y + h, 5, 1, wall[6])
}

// A cut stone arch around the double doors. The threshold follows the
// same slope as the top step, including the turn on the castle terrace.
function portal(a: Art, x: number, y: number, tilt: number) {
  const { p, wall, gold, theme, roof, sun } = a
  const neon = theme === 'neon'
  const plank = neon ? roof : ['#381d32', '#762d29', '#bd582e', '#ffbb65', '#ffda75']
  for (let u = -7; u <= 7; u++) {
    const arch = neon ? Math.min(6, 9 - Math.abs(u)) : Math.round(Math.sqrt(49 - u * u))
    const slope = Math.floor((u * tilt) / 2)
    const top = y - 9 - arch + Math.round(slope / 2)
    const h = y + slope - top
    box(p, x + u, top, 1, h + 1, wall[0])
    box(
      p,
      x + u,
      top + 1,
      1,
      Math.abs(u) > 5 ? h - 1 : 2,
      wall[(u + 7) % 4 === 0 ? 2 : u * sun < 0 ? 4 : 6],
    )
    if (Math.abs(u) > 4) continue
    const head = y - 8 + Math.round(slope / 2) - (neon ? 4 : Math.round(Math.sqrt(20 - u * u)))
    box(p, x + u, head, 1, y + slope - head, plank[u === 0 ? 0 : u % 2 ? 1 : 2])
    if (u !== 0) box(p, x + u, head + 1, 1, 2, plank[4])
  }
  for (const i of [-1, 1]) {
    box(p, x + 6 * i - 2, y - 9 + tilt * i, 5, 2, wall[1])
    box(p, x + 6 * i - 2, y - 9 + tilt * i, 5, 1, wall[6])
    for (const dy of [4, 8])
      for (let dx = 2; dx <= 4; dx++)
        box(p, x + dx * i, y - dy + Math.floor((dx * i * tilt) / 2), 1, 1, wall[0])
    box(p, x + i, y - 6, 1, 2, gold[4])
  }
  if (neon) {
    box(p, x - 5, y - 13, 11, 2, roof[4])
    box(p, x - 3, y - 13, 7, 1, roof[5])
  }
}

/** One plinth runs all the way around the landmark. The gate and side
 * bays rise out of it, even on an asymmetric or stepped foundation. */
export function hall(a: Art, lot: Plot, fortified: boolean) {
  const { p, wall, roof, sun, theme } = a
  const [x, y] = lot.prop.at
  const l = lot.first - x,
    r = lot.last - x,
    door = lot.door - x
  const foot = (u: number) => (lot.wall[u - l] ?? lot.level(x + u)) - y - 1
  const eave = (u: number) => -22 - Math.floor(Math.max(0, Math.abs(u - door) - 9) / 2)
  for (let u = l; u <= r; u++) {
    const end = foot(u)
    const side = u > door + 9 ? 1 : u < door - 9 ? -1 : 0
    const tone = side === sun ? 5 : side ? 3 : 4
    for (let j = 0; j <= end - eave(u); j++) {
      const seam = (u + Math.floor(j / 4) * 4) % 9 === 0
      const shade =
        u === l || u === r || !j
          ? 0
          : j === 1
            ? 2
            : j === 2
              ? 5
              : j === 3
                ? 1
                : tone - Number(seam || j % 4 === 0)
      box(p, u, end - j, 1, 1, wall[shade])
    }
  }
  // Sloping side aisles join the tower at the same spring line.
  for (let u = l - 2; u <= r + 2; u++) {
    const low = eave(u)
    const reach = Math.max(0, Math.min(u - l + 2, r + 2 - u))
    const h = Math.min(8, 2 + reach)
    const tone = light(u, Math.max(-l, r), sun)
    for (let j = 0; j < h; j++) {
      const color =
        j === 0 || j === h - 1
          ? 0
          : j === 1
            ? 4
            : Math.max(1, tone - 1 - Number(j % 4 === 2 || (u + 2 * Math.floor(j / 4)) % 6 === 0))
      box(p, u, low - j, 1, 1, roof[color])
    }
    if (h > 3) box(p, u, low - h + 2, 1, 1, roof[3])
    if (fortified && theme === 'meadow') {
      box(p, u, low - 1, 1, 1, a.gold[tone])
      if (u % 4 === 0) box(p, u, low + 3, 1, 1, wall[1])
    }
    box(p, u, low + 1, 1, 3, wall[1])
    box(p, u, low + 1, 1, 1, theme === 'neon' ? a.gold[2] : wall[u % 4 === 0 ? 3 : 6])
  }
  for (const side of [-1, 1]) {
    const edge = side < 0 ? l : r
    const w = Math.abs(edge - door)
    const n = Math.floor((w - 10) / 8)
    for (let i = 0; i < n; i++) {
      const u = door + side * (14 + 8 * i)
      lancet(a, u, eave(u) + 3)
    }
    const post = edge - side
    pier(a, post, foot(post), eave(post) + 2, side === sun ? 5 : 3)
    if (w > 10) pier(a, door + side * 9, foot(door + side * 9), -22, 4)
  }
  // The entrance gable is bonded into the eaves of both aisles.
  for (let u = -10; u <= 10; u++) {
    const v = -32 + (theme === 'neon' ? Math.max(0, Math.abs(u) - 5) : Math.abs(u))
    box(p, door + u, v, 1, Math.max(0, -17 - v), wall[u * sun > 0 ? 5 : 4])
    box(p, door + u, v - 1, 1, 5, roof[0])
    box(p, door + u, v, 1, 2, roof[u * sun >= 0 ? 4 : 2])
    box(p, door + u, v + 3, 1, 1, wall[6])
  }
  oval(p, door, -23, 4, 4, wall[0])
  oval(p, door, -23, 3, 3, a.identity.dyes[0])
  badge(p, door, -23, a.identity.emblem, a.gold[5])
  portal(a, door, lot.level(lot.door) - y - 1, lot.tilt)
}

export function shaft(a: Art, x: number, top: number, r: number, base: number) {
  const { p, wall, sun, gold, theme } = a
  for (let u = -r; u <= r; u++) {
    const v = top - bevel(u, r)
    const c = light(u, r, sun)
    const edge = Math.abs(u) === r
    const corner = Math.abs(u) === Math.floor(r * 0.48)
    for (let y = v; y <= base; y++) {
      const j = y - v
      const seam = j % 5 === 0 || (u + Math.floor(j / 5) * 4) % 9 === 0
      const shade = edge || y === base ? 0 : j < 3 ? 1 : corner ? 6 : c - Number(seam)
      box(p, x + u, y, 1, 1, wall[shade])
    }
    for (const j of [2, base - top - 5]) {
      box(p, x + u, v + j, 1, 3, wall[0])
      if (u % 4 === 0) box(p, x + u, v + j + 3, 1, 2, wall[1])
      box(p, x + u, v + j + 1, 1, 1, theme === 'sakura' ? gold[3] : wall[5])
    }
  }
}

export function finial(p: Pen, x: number, y: number, gold: string[], ink: string) {
  box(p, x - 1, y - 5, 3, 7, ink)
  box(p, x, y - 5, 1, 6, gold[3])
  oval(p, x, y - 5, 2, 2, ink)
  box(p, x - 1, y - 6, 3, 2, gold[3])
  box(p, x - 1, y - 6, 2, 1, gold[5])
}

// Tiled hips, a lit ridge and one continuous shadow underneath the cornice.
export function spire(a: Art, x: number, y: number, r: number, h: number) {
  const { p, roof, gold, theme, sun } = a
  const pagoda = theme === 'sakura'
  const neon = theme === 'neon'
  for (let u = -r; u <= r; u++) {
    const s = Math.abs(u) / r
    const v = y + h - bevel(u, r)
    const edge =
      y +
      Math.round(
        (h - bevel(r, r)) * (neon ? Math.max(0, (s - 0.34) / 0.66) : s ** (pagoda ? 0.6 : 0.84)),
      )
    for (let j = edge; j <= v + 2; j++) {
      const d = v - j
      const seam = (u + Math.floor(d / 4) * 3) % 7 === 0
      const tile = d % 4 === 0 || (seam && d % 4 !== 3)
      const course = Math.round(((j - y) * r) / h)
      const hip = Math.abs(u) === Math.round(course * 0.46)
      const c = light(u, course, sun)
      const shade =
        j === edge || d === -2 || d === 0
          ? 0
          : d === -1
            ? 4
            : hip
              ? 5
              : Math.max(1, c - 1 - Number(tile))
      box(p, x + u, j, 1, 1, roof[shade])
    }
  }
  if (pagoda) {
    for (const side of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const v = y + h - bevel(r, r) - Math.floor((i * i) / 6)
        box(p, x + side * (r + i), v, 1, 3, roof[0])
        box(p, x + side * (r + i), v + 1, 1, 1, gold[4])
      }
  }
  if (neon) {
    line(p, [x - 2, y], [x + 2, y], gold[3])
    for (const side of [-1, 1]) {
      line(p, [x + side * 3, y + 3], [x + side * 3, y + h - 2], roof[4])
      box(p, x + side * 3 - 1, y + h - 3, 3, 1, gold[3])
    }
  }
  finial(p, x, y, gold, roof[0])
}
