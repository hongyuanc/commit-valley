import { HEIGHT, WIDTH, type Point } from './model'
import { mix, noise, random } from './random'
import { regionFor, type Region } from './regions'

export interface Basin {
  at: Point
  rx: number
  ry: number
}

export interface River {
  center: number[]
  radius: number[]
  source: Point
  falls: number
  bend: Point
}

export interface Crossing {
  from: Point
  to: Point
  style: 'rope' | 'arch'
}

export interface Terrain {
  kind: Region
  north: number[]
  south: number[]
  depth: number[]
  seat: Point
  peaks: Point[]
  crossings: Crossing[]
  pool?: Basin
  river?: River
  square?: Point
}

type Rng = ReturnType<typeof random>

/** Interpolate a side of an island, or the course of a stream. */
function profile(stops: Point[], t: number, smooth = false) {
  for (let i = 1; i < stops.length; i++) {
    const [end, value] = stops[i]
    const [start, prev] = stops[i - 1]
    if (t <= end) {
      const f = (t - start) / (end - start)
      return mix(prev, value, smooth ? f * f * (3 - 2 * f) : f)
    }
  }
  return stops.at(-1)![1]
}

/** Each shore has a line of headlands, then two smaller scales of detail.
 * Unoccupied columns remain empty sky, including between floating islands. */
function outline(seed: number, kind: Region) {
  const north: number[] = Array(WIDTH).fill(HEIGHT)
  const south: number[] = Array(WIDTH).fill(0)
  const depth: number[] = Array(WIDTH).fill(0)
  function ridge(back: Point[], front: Point[], height: number) {
    const first = back[0][0]
    const last = back.at(-1)![0]
    for (let x = first; x <= last; x++) {
      const edge = Math.min(1, (x - first) / 14, (last - x) / 14)
      const rough = (row: number) =>
        (12 * noise(x / 18, row, seed) +
          4 * noise(x / 5, row, seed) +
          2 * noise(x / 2, row, seed) -
          9) *
        edge
      const a = profile(back, x) + rough(1)
      const b = profile(front, x) + rough(2)
      north[x] = Math.round(Math.min(a, b))
      south[x] = Math.round(Math.max(a, b))
      const taper =
        kind === 'islands' ? 1 - 0.42 * Math.abs((2 * x - first - last) / (last - first)) : 1
      const rock = height * taper + 13 * noise(x / 21, 4, seed) + rough(5)
      depth[x] = Math.min(HEIGHT - 5 - south[x], Math.round(6 + edge * rock))
    }
  }
  return { north, south, depth, ridge }
}

type Ridge = ReturnType<typeof outline>['ridge']
type Features = Omit<Terrain, 'kind' | 'north' | 'south' | 'depth'>

function riverside(ridge: Ridge, rng: Rng, seed: number, quiet: number): Features {
  const crest = rng.int(334, 397)
  const upper = rng.int(154, 194)
  const lower = rng.int(184, 216)
  const head = rng.int(188, 230)
  const bend = rng.int(238, 270)
  const tail = lower + rng.int(-20, 5)
  const tip = rng.int(257, 327)
  ridge(
    [
      [10, 151],
      [51, 127],
      [111, rng.int(91, 112)],
      [head, 68],
      [260, 80],
      [crest, 52],
      [440, 87],
      [508, 113],
      [550, 151],
    ],
    [
      [10, 151],
      [52, 189],
      [108, 201],
      [tail, 225],
      [tip, 246],
      [379, 221],
      [427, rng.int(210, 230)],
      [498, 188],
      [550, 151],
    ],
    21,
  )
  const course: Point[] = [
    [0, head],
    [89, head],
    [115, upper],
    [126, upper],
    [159, bend],
    [191, lower],
    [201, lower],
    [222, tail],
  ]
  const center: number[] = [],
    radius: number[] = []
  for (let y = 0; y < HEIGHT; y++) {
    center[y] = Math.round(profile(course, y, true) + 3 * noise(y / 7, 7, seed) - 1.5)
    const broad = Math.max(0, 1 - Math.abs(y - 159) / 19)
    radius[y] = Math.round(11 + 4 * noise(y / 14, 9, seed) + (10 + quiet * 0.5) * broad)
  }
  const crossings: Crossing[] = [
    { from: [upper - 26, 115], to: [upper + 26, 125], style: 'arch' },
    { from: [lower - 27, 201], to: [lower + 27, 191], style: 'arch' },
  ]
  return {
    seat: [crest, rng.int(103, 110)],
    crossings,
    river: { center, radius, source: [head, 88], falls: tail, bend: [bend, 159] },
    peaks: [
      [head + 14, 96],
      [head - 23, 101],
    ],
  }
}

function lakeside(ridge: Ridge, rng: Rng, quiet: number): Features {
  const center = rng.int(259, 301)
  const y = rng.int(155, 164)
  const arm = center - rng.int(133, 153)
  const peak = center + rng.int(10, 62)
  const rx = rng.int(97, 111) + quiet
  const ry = rng.int(41, 46) + Math.round(quiet * 0.4)
  ridge(
    [
      [10, 166],
      [46, 116],
      [arm, 74],
      [center - 40, 68],
      [peak, 48],
      [395, 77],
      [470, 89],
      [534, 132],
      [549, 157],
    ],
    [
      [10, 166],
      [60, 191],
      [109, 207],
      [center - 67, 239],
      [center + 12, 253],
      [center + 90, 232],
      [459, 221],
      [505, 189],
      [549, 157],
    ],
    18,
  )
  return {
    seat: [arm, rng.int(110, 120)],
    pool: { at: [center, y], rx, ry },
    peaks: [
      [peak, 83],
      [peak + 41, 90],
      [peak - 34, 92],
    ],
    crossings: [],
  }
}

function highlands(ridge: Ridge, rng: Rng): Features {
  const crest = rng.int(174, 241)
  const apron = rng.int(275, 356)
  const spine = rng.int(372, 414)
  ridge(
    [
      [13, 165],
      [51, 120],
      [crest - 71, 76],
      [crest, 52],
      [crest + 56, 64],
      [329, 90],
      [spine, 62],
      [483, 106],
      [539, 167],
    ],
    [
      [13, 165],
      [80, 196],
      [128, 189],
      [183, 224],
      [245, 211],
      [apron, 236],
      [405, 205],
      [445, 211],
      [512, 186],
      [539, 167],
    ],
    42,
  )
  return {
    seat: [crest, rng.int(100, 106)],
    peaks: [
      [crest + 75, 88],
      [crest - 77, 98],
      [spine, 103],
      [spine + 39, 112],
      [spine - 34, 114],
    ],
    crossings: [],
  }
}

function woodland(ridge: Ridge, rng: Rng, quiet: number): Features {
  const x = rng.int(143, 201)
  const y = rng.int(144, 170)
  const rx = rng.int(30, 35) + quiet
  const high = rng.int(315, 381)
  const glen = rng.int(250, 289)
  ridge(
    [
      [15, 151],
      [40, 113],
      [91, 91],
      [142, 94],
      [194, 63],
      [glen - 20, 76],
      [glen, 96],
      [high, 64],
      [420, 72],
      [460, 110],
      [500, 107],
      [543, 145],
    ],
    [
      [15, 151],
      [57, 190],
      [112, 216],
      [162, 231],
      [223, 223],
      [glen, 241],
      [339, 214],
      [403, 237],
      [464, 199],
      [517, 189],
      [543, 145],
    ],
    22,
  )
  return {
    seat: [high, rng.int(116, 137)],
    pool: { at: [x, y], rx, ry: rx / 2 },
    peaks: [],
    crossings: [],
  }
}

function tradingPost(ridge: Ridge, rng: Rng): Features {
  const x = rng.int(243, 300),
    y = rng.int(163, 176)
  const seat: Point = [x + rng.int(26, 61), rng.int(104, 108)]
  const gate = rng.int(253, 312)
  ridge(
    [
      [12, 144],
      [91, 97],
      [172, 86],
      [seat[0], 50],
      [425, 87],
      [467, 88],
      [546, 137],
    ],
    [
      [12, 144],
      [80, 182],
      [98, 206],
      [gate - 68, 226],
      [gate, 252],
      [gate + 88, 221],
      [473, 205],
      [485, 183],
      [546, 137],
    ],
    16,
  )
  return { seat, square: [x, y], peaks: [], crossings: [] }
}

function archipelago(ridge: Ridge, rng: Rng): Features {
  const left = rng.int(125, 151),
    right = rng.int(404, 431)
  const a = left + rng.int(31, 44),
    b = right - rng.int(30, 45)
  const center = Math.round((a + b) / 2)
  const west = rng.int(135, 180),
    east = rng.int(163, 201)
  const end = rng.int(139, 150)
  const start = rng.int(128, 149)
  const crown = center + rng.int(-14, 14)
  ridge(
    [
      [6, west],
      [52, west - 42],
      [left - 39, west - 52],
      [left, west],
    ],
    [
      [6, west],
      [35, west + 38],
      [left - 51, west + 59],
      [left, west],
    ],
    42,
  )
  ridge(
    [
      [a, start],
      [a + 34, 86],
      [crown, 49],
      [b - 38, 84],
      [b, end],
    ],
    [
      [a, start],
      [a + 42, 173],
      [center + 10, 199],
      [b - 38, 179],
      [b, end],
    ],
    59,
  )
  ridge(
    [
      [right, east],
      [right + 41, east - 60],
      [526, east - 38],
      [554, east],
    ],
    [
      [right, east],
      [right + 32, east + 34],
      [right + 56, east + 53],
      [526, east + 31],
      [554, east],
    ],
    36,
  )
  const crossings: Crossing[] = [
    { from: [left - 15, west + 1], to: [a + 20, start - 4], style: 'rope' },
    { from: [b - 15, end + 1], to: [right + 16, east - 3], style: 'rope' },
  ]
  return { seat: [crown, rng.int(105, 113)], peaks: [], crossings }
}

export function terrain(seed: number, quietDays: number): Terrain {
  const kind = regionFor(seed)
  const rng = random(seed)
  const quiet = Math.min(12, Math.round(Math.sqrt(quietDays)))
  const { ridge, ...land } = outline(seed, kind)
  let shape: Features
  switch (kind) {
    case 'river':
      shape = riverside(ridge, rng, seed, quiet)
      break
    case 'lake':
      shape = lakeside(ridge, rng, quiet)
      break
    case 'mountain':
      shape = highlands(ridge, rng)
      break
    case 'forest':
      shape = woodland(ridge, rng, quiet)
      break
    case 'town':
      shape = tradingPost(ridge, rng)
      break
    case 'islands':
      shape = archipelago(ridge, rng)
      break
  }
  return { kind, ...land, ...shape }
}

export function onLand(land: Terrain, x: number, y: number, margin = 0) {
  return y >= land.north[x] + margin && y <= land.south[x] - margin
}

/** Signed distance is negative inside water. */
export function bank({ pool, river }: Terrain, x: number, y: number) {
  if (pool) {
    const [u, v] = pool.at
    return (
      Math.hypot(x - u, ((y - v) * pool.rx) / pool.ry) -
      pool.rx +
      Math.sin(x / 8 + y / 4) * 3 +
      Math.sin(x / 5 - y / 7) * 2
    )
  }
  if (river) return Math.max(river.source[1] - y, Math.abs(river.center[y] - x) - river.radius[y])
  return 100
}
