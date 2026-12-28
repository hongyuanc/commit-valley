import type { Theme } from '../world/themes'
import { DragonGrid } from './dragonGrid'

// Transparent, ink, shaded scales through sunlit edges, accent, gold and glint.
// The wings share the village's cool outline and warm reflected light.
export const dragonColors = {
  meadow: [
    '',
    '#351c37',
    '#692039',
    '#a62632',
    '#dc3826',
    '#fa6625',
    '#ff9a3b',
    '#80283e',
    '#c35527',
    '#f99529',
    '#ffce4a',
    '#fff299',
    '#fff9dc',
    '#30203c',
    '#ffc141',
    '#fff5bf',
  ],
  sakura: [
    '',
    '#211c38',
    '#153049',
    '#165352',
    '#138270',
    '#29baa0',
    '#75e5b2',
    '#7a1f40',
    '#bb2134',
    '#ed4226',
    '#ff8531',
    '#ffce56',
    '#fff6ac',
    '#fff9d2',
    '#efa044',
    '#ffd876',
  ],
  neon: [
    '',
    '#100f2d',
    '#211946',
    '#34316c',
    '#535693',
    '#858cd5',
    '#d5dafa',
    '#541756',
    '#972270',
    '#de208d',
    '#ff60b9',
    '#ffbef6',
    '#ffffff',
    '#1267bd',
    '#11dfff',
    '#aaffff',
  ],
}

function eye(g: DragonGrid, x: number, y: number) {
  g.fill(1, x - 2, y - 1, x, y - 2, x + 2, y - 1, x + 2, y + 2, x - 1, y + 2, x - 2, y + 1)
  g.line(14, x - 1, y + 1, x + 1, y + 1)
  g.dot(14, x + 1, y)
  g.dot(12, x - 1, y - 1)
  g.line(12, x - 1, y, x, y - 1)
  g.dot(1, x, y)
  if (g.scale === 1) g.dot(1, x + 1, y + 1)
}

// Each beat has its own elbow, leading tip and trailing fingers. The web
// catches air on the power stroke, then folds close on the recovery.
const sails = [
  [35, 15, 57, 3, 54, 18, 49, 29, 43, 35],
  [36, 18, 60, 8, 57, 22, 51, 31, 44, 36],
  [41, 29, 61, 26, 56, 35, 50, 39, 43, 40],
  [36, 45, 51, 54, 52, 49, 49, 45, 42, 42],
  [27, 51, 37, 68, 46, 61, 48, 52, 43, 44],
  [29, 47, 42, 62, 47, 55, 45, 49, 40, 44],
  [39, 36, 55, 34, 53, 39, 48, 42, 41, 42],
  [34, 23, 52, 12, 50, 25, 45, 33, 40, 37],
]
function sail(g: DragonGrid, beat: number, far: boolean) {
  const [a, b, c, d, e, f, h, i, j, k] = sails[beat]
  const x = far ? 25 : 30,
    y = far ? 34 : 37
  const dir = b > y ? -1 : 1
  const u = far ? a - 7 : a,
    v = far ? b - 2 : b
  const tip = far ? c - 11 : c,
    top = far ? Math.max(2, d - 3) : d
  const s = far ? e - 11 : e,
    t = far ? f - 4 : f
  const m = far ? h - 10 : h,
    n = far ? i - 3 : i
  const r = far ? j - 8 : j,
    z = far ? k - 2 : k
  const arc = (q: number, w: number, back: number, low: number) => [
    (2 * q + 2 * back + u) / 5,
    (2 * w + 2 * low + v) / 5,
  ]
  const edge = [
    x - 2,
    y,
    u - 3,
    v + dir,
    u - 1,
    v - 2 * dir,
    u + 3,
    v - 2 * dir,
    tip,
    top,
    ...arc(tip, top, s, t),
    s,
    t,
    ...arc(s, t, m, n),
    m,
    n,
    ...arc(m, n, r, z),
    r,
    z,
    x + 1,
    y + 2 * dir,
  ]
  const shadow = far ? 2 : 3
  g.fill(far ? 8 : 9, ...edge)
  if (beat !== 6 && beat !== 3) {
    g.fill(far ? 9 : 10, u, v, tip, top, ...arc(tip, top, s, t), s, t)
    g.fill(far ? 8 : 10, u, v, s - 2, t, ...arc(s, t, m, n), m - 1, n)
    if (!far) {
      g.line(11, u + 2, v, tip - 3, top + 2 * dir)
      if (g.scale > 1) g.line(11, u + 4, v + dir, s - 4, t - dir)
    }
    g.line(8, s - 1, t, u, v, m - 1, n)
    g.line(shadow, s, t, u, v, m, n)
    g.line(shadow, u, v, r, z)
  }
  g.fill(shadow, x - 1, y, u - 2, v, u + 1, v - dir, tip, top, u + 2, v + dir, x + 2, y + dir)
  g.line(far ? 4 : 5, x, y - dir, u, v - dir, tip - 1, top)
  g.line(far ? 5 : 6, u - 1, v - dir, u + 2, v - dir)
  if (!far) {
    g.line(2, x + 1, y + dir, u + 2, v + dir)
    g.line(11, u - 1, v - dir, u + 1, v - dir)
  }
  g.line(1, ...edge)
  g.line(2, x - 2, y, x + 1, y + 2 * dir)
  if (g.scale > 1 && !far) {
    g.line(6, x - 1, y - 2 * dir, u - 1, v)
    g.dot(12, u, v)
  }
}

function sky(g: DragonGrid, beat: number) {
  const f = [0, 0, 1, 1, 1, 0, -1, -1][beat]
  const w = [0, -2, 0, 2, 3, 2, 1, 0][beat]
  sail(g, beat, true)
  // Far claws, then the curling tail behind the haunch.
  for (const x of [18, 34]) {
    g.shape(
      2,
      ...[x, 41, x + 4, 42, x + 2, 49 + f, x - 1, 51 + f],
      ...[x - 5, 51 + f, x - 4, 48 + f, x, 47 + f],
    )
    g.line(8, x - 4, 50 + f, x - 1, 50 + f)
  }
  g.shape(
    3,
    ...[34, 35, 43, 34, 50, 39, 54, 42 + f, 58, 42 + f, 61, 39 + w],
    ...[61, 34 + w, 64, 34 + w, 64, 41 + w, 61, 45 + f, 57, 47 + f, 51, 47 + f],
    ...[43, 44, 34, 45],
  )
  g.fill(4, 40, 35, 45, 36, 52, 42 + f, 57, 44 + f, 60, 43 + f, 56, 46 + f, 48, 43, 43, 40)
  g.line(6, 41, 35, 45, 36, 52, 42 + f, 56, 43 + f, 60, 42 + f, 62, 38 + w)
  g.line(9, 46, 44, 53, 46 + f, 57, 46 + f)
  g.shape(4, 62, 37 + w, 57, 34 + w, 63, 27 + w, 66, 34 + w, 64, 34 + w)
  g.fill(10, 60, 33 + w, 63, 29 + w, 64, 33 + w, 62, 35 + w)
  g.dot(12, 62, 32 + w)
  // Back spines, breast and a row of curved belly plates.
  for (const x of [20, 27, 34, 41]) g.shape(9, x, 35, x + 5, 29, x + 6, 36)
  g.shape(
    4,
    ...[11, 32, 17, 25, 21, 27, 24, 34, 32, 32, 40, 34],
    ...[45, 38, 43, 44, 38, 47, 30, 49, 24, 48, 18, 45],
    ...[15, 41],
  )
  g.fill(3, 21, 33, 25, 36, 34, 35, 42, 37, 43, 43, 38, 46, 28, 47, 21, 42)
  g.fill(5, 17, 31, 19, 29, 23, 36, 30, 35, 34, 37, 25, 40, 19, 38)
  g.fill(9, 14, 36, 18, 35, 23, 41, 30, 45, 36, 46, 29, 48, 24, 47, 18, 44)
  g.fill(10, 15, 36, 18, 36, 21, 41, 25, 45, 21, 44, 18, 42)
  g.line(11, 15, 37, 17, 40, 20, 43)
  if (g.scale > 1)
    for (const [x, y, end] of [
      [19, 39, 41],
      [22, 42, 44],
      [26, 45, 46],
    ])
      g.line(8, x, y, x - 2, end)
  // Tucked foreleg and a separate, heavier rear leg.
  g.shape(4, 22, 40, 26, 41, 26, 45, 21, 48 + f, 21, 50 + f, 16, 50 + f, 17, 47 + f, 21, 44)
  g.line(6, 23, 41, 24, 42, 23, 44, 20, 46 + f)
  g.line(11, 17, 49 + f, 19, 49 + f)
  g.shape(
    3,
    ...[34, 41, 39, 39, 43, 42, 41, 47, 44, 50 - f],
    ...[43, 53 - f, 37, 53 - f, 36, 51 - f, 39, 49 - f, 34, 47],
  )
  g.fill(4, 35, 42, 39, 40, 41, 42, 40, 46, 38, 47, 35, 45)
  g.line(5, 35, 43, 37, 41, 39, 41)
  g.line(10, 37, 52 - f, 39, 51 - f, 42, 52 - f)
  sail(g, beat, false)
  // Brow, swept horns and a short turned-up muzzle.
  g.shape(9, 7, 26, 7, 20, 6, 17, 11, 20, 13, 25)
  g.line(11, 7, 18, 9, 22)
  g.shape(4, 2, 31, 6, 30, 8, 25, 12, 23, 18, 23, 22, 27, 21, 32, 18, 35, 12, 37, 5, 37, 2, 35)
  g.fill(3, 18, 25, 21, 27, 20, 31, 16, 34, 10, 36, 17, 30)
  g.shape(9, 15, 24, 19, 19, 23, 15, 22, 22, 19, 26)
  g.fill(10, 16, 24, 22, 17, 20, 22, 18, 24)
  g.line(11, 17, 23, 22, 17)
  g.shape(4, 17, 28, 25, 24, 23, 30, 18, 32)
  g.line(6, 19, 28, 24, 25)
  g.line(3, 19, 30, 22, 28)
  g.fill(5, 3, 32, 8, 31, 9, 26, 15, 24, 17, 26, 13, 28, 10, 33, 4, 34)
  g.line(6, 8, 29, 10, 26, 14, 25)
  g.fill(10, 4, 35, 12, 34, 15, 33, 12, 36, 5, 36)
  g.line(2, 3, 34, 10, 34, 13, 33)
  g.dot(1, 5, 32)
  g.dot(11, 4, 31)
  eye(g, 12, 29)
  g.line(6, 16, 31, 18, 30)
  g.line(4, 13, 32, 15, 31)
  g.dot(12, 9, 35)
  if (g.scale > 1) {
    g.line(9, 13, 26, 15, 25)
    g.dot(6, 6, 32)
  }
}

// A wave travels nose to tail. Sample it for the claws, crest and tail
// streamers too, so the ornaments never skate along the spine.
function jade(g: DragonGrid, beat: number) {
  const phase = (beat * Math.PI) / 8
  const spine = (x: number) => {
    const u = x - 16
    const wave = Math.sin(u * 0.169 - phase) * Math.min(1, u / 24)
    return 36 + wave * (7 + u / 12) + Math.sin(u * 0.34) * 1.5 - Math.max(0, u - 35) * 0.54
  }
  const radius = (x: number) => 6.8 - (x - 16) * 0.084
  const feet = (x: number, reach: number) => {
    const v = spine(x),
      k = v + reach
    g.shape(
      3,
      ...[x - 2, v + 1, x + 2, v, x + 4, k - 4, x, k],
      ...[x + 1, k + 3, x - 3, k + 2, x - 4, k - 1, x, k - 4],
    )
    g.line(5, x + 1, v + 4, x + 2, k - 4, x - 2, k)
    g.line(11, x - 4, k + 3, x - 3, k + 1, x, k + 2, x + 2, k + 3)
    g.dot(12, x - 2, k + 2)
  }
  feet(26, 9)
  feet(46, 7)
  const path = (offset: number, start = 16, end = 60) => {
    const xy = []
    for (let x = start; x <= end; x += 2) xy.push(x, spine(x) + radius(x) * offset)
    return xy
  }
  const back = (offset: number) => {
    const xy = []
    for (let x = 60; x >= 16; x -= 2) xy.push(x, spine(x) + radius(x) * offset)
    return xy
  }
  const tail = spine(60)
  const wind = Math.cos(phase) * 4
  g.shape(
    9,
    ...[57, tail + 1, 59, tail - 5, 65, tail - 11 + wind, 64, tail - 5 + wind],
    ...[67, tail - 7 + wind, 65, tail + wind, 62, tail + 3, 59, tail + 4],
  )
  g.fill(
    10,
    ...[59, tail, 61, tail - 4, 64, tail - 7 + wind],
    ...[62, tail, 65, tail - 3 + wind, 62, tail + 2],
  )
  g.line(11, 59, tail + 2, 62, tail - 2)
  for (let x = 25; x <= 54; x += 5) {
    const y = spine(x) - radius(x)
    const h = x < 36 ? 6 : 4
    g.shape(9, x - 3, y + 4, x + 1, y - h + 2, x + 4, y - h, x + 2, spine(x + 2), x + 1, y + 4)
    g.line(10, x, y, x + 3, y - h + 2)
  }
  g.shape(3, ...path(-1), ...back(1))
  g.fill(4, ...path(-0.8), ...back(0.23))
  g.line(5, ...path(-0.67))
  g.fill(14, ...path(0.48), ...back(0.83))
  g.line(12, ...path(0.56))
  if (g.scale > 1) {
    for (let x = 23; x < 55; x += 4) {
      const y = spine(x)
      g.line(5, x, y - 1, x + 1, y, x + 2, y - 1)
      g.line(8, x, y + radius(x) * 0.56, x - 1, y + radius(x) * 0.89)
    }
    g.line(6, ...path(-0.66, 30, 36))
  }
  g.line(1, ...path(-1))
  g.line(1, ...path(1))
  feet(20, 10)
  feet(40, 9)
  // Vermilion ruff and long swept cheek locks.
  const curl = 2 * Math.sin(phase)
  g.shape(
    8,
    ...[10, 29, 8, 20, 14, 23, 17, 17, 20, 22, 29, 19 + curl],
    ...[25, 25, 35, 23 + curl, 30, 28 + curl, 24, 30, 30, 34 + curl, 24, 36],
    ...[21, 33, 22, 39, 15, 36],
  )
  g.fill(
    9,
    ...[11, 28, 11, 23, 15, 26, 18, 21, 20, 25, 26, 23 + curl],
    ...[22, 27, 32, 25 + curl, 22, 30, 27, 33 + curl, 18, 31, 20, 36],
    ...[14, 33],
  )
  g.line(10, 14, 28, 21, 26, 24, 24 + curl)
  g.line(10, 16, 30, 22, 29, 28, 26 + curl)
  // Branching antlers and pointed ear.
  for (const x of [8, 14]) {
    const y = x === 8 ? 28 : 26
    g.shape(
      14,
      ...[x, y, x + 1, y - 6, x + 6, y - 13, x + 5, y - 8],
      ...[x + 10, y - 10, x + 9, y - 7, x + 4, y - 5, x + 3, y],
    )
    g.line(12, x + 1, y - 1, x + 2, y - 6, x + 5, y - 11)
    g.line(11, x + 3, y - 6, x + 8, y - 8)
  }
  g.shape(4, 13, 29, 22, 25, 20, 30, 15, 32)
  g.line(6, 16, 29, 20, 27)
  // Long nose, open jaw, beard and two curling gold whiskers.
  g.shape(
    4,
    ...[1, 34, 3, 32, 6, 32, 8, 27, 12, 25, 16, 28],
    ...[17, 33, 20, 33, 18, 38, 14, 36, 9, 39, 4, 39],
    ...[2, 37],
  )
  g.fill(5, 3, 34, 7, 33, 9, 28, 13, 27, 10, 33, 6, 35)
  g.line(6, 4, 33, 7, 33, 9, 29, 12, 27)
  g.fill(2, 3, 36, 11, 34, 14, 33, 12, 37, 6, 38)
  g.line(12, 5, 36, 6, 37, 7, 36)
  g.line(12, 8, 38, 12, 36)
  eye(g, 11, 31)
  g.dot(1, 4, 34)
  g.shape(9, 7, 39, 13, 36, 12, 41, 9, 44, 5, 44, 8, 42)
  g.line(11, 11, 38, 10, 41, 8, 43)
  g.line(11, 2, 35, 0, 38, 1, 42)
  g.line(11, 6, 35, 12, 34, 17, 39 + curl, 21, 39 + curl, 23, 37 + curl)
  if (g.scale > 1) g.line(12, 14, 34, 17, 36 + curl, 21, 36 + curl)
}

// Twin folding vanes. Each blade pivots on the same shoulder bearing.
// The cutout between the two illuminated panels stays open on the glide.
function vane(g: DragonGrid, beat: number, far: boolean) {
  const [u, v, a, b] = [
    [42, 22, 57, 6],
    [43, 22, 58, 7],
    [44, 24, 60, 10],
    [46, 28, 62, 17],
    [47, 34, 64, 28],
    [47, 41, 61, 43],
    [42, 47, 53, 60],
    [40, 46, 51, 57],
    [42, 41, 57, 44],
    [44, 34, 59, 29],
    [43, 28, 57, 18],
    [42, 24, 56, 10],
  ][beat]
  const x = far ? 24 : 32,
    y = far ? 33 : 38
  const mid = u - (far ? 9 : 0),
    lift = v - (far ? 4 : 0)
  const tip = a - (far ? 12 : 0),
    cap = b - (far ? 4 : 0)
  const down = beat >= 5 && beat <= 8
  const sign = down ? -1 : 1
  const w = beat === 4 || beat === 9 ? 3 : 6
  const edge = [
    x - 2,
    y - sign,
    mid - 3,
    lift - sign * 3,
    tip,
    cap,
    tip - 3,
    cap + sign * 9,
    mid + 3,
    lift + sign * w,
    x + 4,
    y + sign * 3,
  ]
  g.fill(2, ...edge)
  g.fill(
    far ? 4 : 9,
    ...[x + 3, y - sign, mid, lift, tip - 1, cap + sign * 2],
    ...[mid + 3, lift + sign * (w - 1), x + 4, y + sign * 2],
  )
  g.line(far ? 5 : 10, x + 4, y, mid + 2, lift + sign * 2, tip - 2, cap + sign * 3)
  g.line(far ? 6 : 11, mid + 2, lift, tip - 1, cap + sign)
  g.fill(4, x - 2, y, mid - 3, lift - 2 * sign, tip, cap, mid, lift, x + 1, y + sign)
  g.line(6, x - 1, y - sign, mid - 3, lift - sign * 2, tip, cap)
  g.line(1, ...edge, x - 2, y - sign)
  if (!far && w > 3) {
    g.shape(
      3,
      ...[x + 1, y + sign, mid + 3, lift + sign * (w + 1), tip - sign * 4, cap + sign * 15],
      ...[mid + 4, lift + sign * (w + 6), x + 1, y + sign * 5],
    )
    g.line(14, x + 7, y + sign * 2, mid + 3, lift + sign * (w + 3), tip - sign * 5, cap + sign * 16)
  }
}

function mecha(g: DragonGrid, beat: number) {
  const phi = (beat * Math.PI) / 6
  vane(g, beat, true)
  // A segmented tail with a luminous edge and harpoon tip.
  const joint = (x: number) =>
    41 + Math.sin(0.16 * (x - 39) - phi) * (x - 32) * 0.17 - (x - 49) * 0.29
  for (let i = 3; i >= 0; i--) {
    const x = 37 + i * 6,
      y = joint(x),
      v = joint(x + 6),
      h = 6 - i
    g.shape(2, x - 1, y - h, x + 5, v - h + 1, x + 8, v, x + 4, v + h - 1, x - 1, y + h)
    g.fill(3, x, y - h + 1, x + 5, v - h + 2, x + 6, v, x, y + 1)
    g.line(5, x, y - h + 1, x + 5, v - h + 2)
    g.line(14, x + 1, y + h - 2, x + 5, v + h - 2)
  }
  const t = joint(61)
  g.shape(4, 58, t, 64, t - 7, 66, t - 8, 65, t, 61, t + 3)
  g.line(14, 60, t, 65, t - 6)
  g.line(15, 62, t, 64, t - 3)
  // Armoured breast, servo claws, swept dorsal plates.
  g.shape(2, 13, 35, 20, 31, 28, 33, 34, 28, 32, 35, 40, 34, 45, 38, 42, 47, 33, 49, 23, 46, 18, 42)
  g.fill(4, 18, 36, 25, 33, 30, 34, 26, 39, 23, 42)
  g.line(6, 22, 34, 27, 35, 24, 39)
  g.line(14, 22, 42, 27, 45, 31, 45)
  for (const x of [21, 36]) {
    const y = (x === 21 ? 42 : 45) + Math.round(Math.cos(phi))
    g.shape(3, x, y - 3, x + 5, y, x + 4, y + 5, x - 2, y + 7, x - 5, y + 6, x, y + 2)
    g.line(5, x + 1, y - 1, x + 2, y + 2, x - 2, y + 5)
    g.line(10, x - 3, y + 6, x, y + 6)
  }
  vane(g, beat, false)
  g.shape(3, 25, 38, 30, 33, 35, 34, 39, 39, 35, 44, 29, 44)
  g.line(6, 27, 37, 30, 34, 34, 35)
  g.fill(1, 29, 38, 32, 36, 35, 38, 34, 42, 31, 42)
  g.line(14, 30, 38, 33, 38, 34, 40, 32, 41, 30, 38)
  g.dot(12, 32, 39)
  if (g.scale > 1) {
    g.line(5, 29, 42, 32, 43, 35, 42)
    g.dot(10, 34, 35)
  }
  // Arrowhead helmet, paired horns, cyan visor and split jaw.
  g.shape(3, 8, 29, 9, 21, 16, 28, 20, 29, 18, 32)
  g.line(6, 10, 23, 12, 28)
  g.shape(
    4,
    ...[2, 36, 8, 30, 15, 26, 23, 27, 30, 20, 29, 28],
    ...[23, 34, 26, 36, 20, 42, 11, 41, 8, 43, 3, 41],
  )
  g.fill(2, 3, 38, 10, 32, 17, 31, 22, 34, 24, 36, 19, 41, 11, 40, 7, 42, 3, 40)
  g.fill(5, 4, 35, 10, 29, 18, 27, 21, 29, 12, 30)
  g.line(6, 8, 31, 14, 28, 20, 28)
  g.line(5, 11, 28, 10, 24)
  g.fill(1, 5, 37, 11, 32, 17, 31, 21, 33, 18, 38, 9, 39, 6, 40)
  g.fill(14, 7, 37, 12, 33, 18, 33, 16, 36, 10, 37)
  g.line(15, 9, 36, 13, 33, 17, 33)
  g.dot(12, 11, 35)
  g.fill(3, 18, 30, 28, 23, 27, 28, 22, 33, 18, 37)
  g.line(6, 18, 30, 28, 22)
  g.line(10, 23, 29, 28, 25)
  g.line(5, 4, 39, 9, 41, 13, 39)
  g.line(14, 18, 39, 21, 36)
  g.dot(12, 4, 37)
}

// Each cycle divides the 144 frames of the complete village loop.
export const flightCycle = { meadow: 8, sakura: 16, neon: 12 }

export function dragonPose(theme: Theme, scale: number, frame: number) {
  const beat = frame % flightCycle[theme]
  const g = new DragonGrid(scale)
  if (theme === 'sakura') jade(g, beat)
  else if (theme === 'neon') mecha(g, beat)
  else sky(g, beat)
  return g
}
