import { frames } from '../art/atlas'
import { sampleRoute } from './roads'
import { foundingPlots } from './founding'
import { hillside } from './foundations'
import { HEIGHT, WIDTH, type Point, type World } from './model'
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
  surface?: 'rock' | 'timber' | 'stone'
}

export interface Terrain {
  kind: Region
  young?: 1 | 2
  fire?: Point
  landings?: Point[]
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
export function outline(seed: number, kind: Region) {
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
      const b = profile(front, x) + rough(2) * (kind === 'town' ? 0.25 : 1)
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
      [52, 199],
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
    // A horizontal section widens where the river runs across the valley.
    const turn = y > 125 && y < 191 ? Math.sin((Math.PI * (y - 125)) / 66) : 0
    const swell = Math.abs(Math.sin((Math.PI * (y - 125)) / 33)) * turn
    radius[y] = Math.round(
      12 + 4 * noise(y / 14, 9, seed) + (10 + quiet * 0.5) * broad + 17 * swell,
    )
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
  const center = rng.int(207, 210)
  const y = rng.int(145, 155)
  const arm = rng.int(383, 413)
  const peak = center + rng.int(10, 62)
  const rx = rng.int(91, 92) + Math.floor(quiet / 5)
  const ry = rng.int(41, 46) + Math.round(quiet * 0.4)
  ridge(
    [
      [10, 166],
      [46, 116],
      [112, 83],
      [center - 40, 68],
      [peak, 48],
      [arm, 65],
      [470, 89],
      [534, 132],
      [549, 157],
    ],
    [
      [10, 166],
      [57, 202],
      [109, 207],
      [center - 67, 239],
      [center + 12, 253],
      [center + 127, 237],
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
      [59, 201],
      [80, 200],
      [128, 189],
      [183, 224],
      [245, 211],
      [apron, 242],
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
  const x = rng.int(155, 201)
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
      [57, 198],
      [112, 216],
      [162, 231],
      [223, 223],
      [glen, 241],
      [339, 235],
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
  const x = rng.int(231, 241),
    y = rng.int(156, 165)
  const seat: Point = [x + rng.int(26, 61), rng.int(104, 108)]
  const gate = rng.int(246, 274)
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
      [53, 201],
      [80, 206],
      [98, 206],
      [gate - 68, 226],
      [gate, 252],
      [gate + 88, 239],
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
    right = rng.int(431, 437)
  const a = left + rng.int(31, 44),
    b = right - rng.int(25, 30)
  const center = Math.round((a + b) / 2)
  const west = rng.int(147, 158),
    east = rng.int(158, 173)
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
      [35, west + 47],
      [left - 33, west + 59],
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
      [center + 10, 225],
      [354, 231],
      [b - 15, 194],
      [b, end],
    ],
    59,
  )
  ridge(
    [
      [right, east],
      [right + 31, east - 60],
      [526, east - 38],
      [554, east],
    ],
    [
      [right, east],
      [right + 28, east + 34],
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

export function terrain(seed: number, quietDays: number, kind = regionFor(seed)): Terrain {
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
  hillside(land.north, 'keep', shape.seat)
  const { buildings } = foundingPlots(seed)
  hillside(land.north, 'mill', buildings.mill)
  hillside(land.north, 'tower', buildings.tower)
  return { kind, ...land, ...shape }
}

/** Grow the rear bank under the full terrace and the foot of the snowy
 * ridge, including its painted trees. Do this after surveying the village
 * so that the new turf never moves an existing house or field. */
export function alpineBank({ north, seat, peaks }: Terrain) {
  const [x, y] = seat
  const [summit, foot] = peaks[2]
  for (let u = x - 111; u <= x + 111; u++) {
    const rise = Math.round(Math.max(0, Math.abs(u - x) - 48) * 0.38)
    north[u] = Math.min(north[u], y - 36 + rise)
  }
  for (let u = summit - 68; u <= summit + 70; u++) {
    const rise = Math.round(Math.max(0, Math.abs(u - summit) - 43) * 0.58)
    north[u] = Math.min(north[u], foot - 19 + rise)
  }
}

/** At the market the back ridge is still short. Leave enough solid turf
 * under every occupied plot so Township can extend the ridge in place. */
export function villageBank(
  land: Terrain,
  { props, paths, fields, neighbors }: Pick<World, 'props' | 'paths' | 'fields' | 'neighbors'>,
) {
  const limit = new Int16Array(WIDTH).fill(HEIGHT)
  function protect([x, y]: Point, half: number, depth: number) {
    for (let u = Math.max(0, x - half); u <= Math.min(WIDTH - 1, x + half); u++)
      limit[u] = Math.min(limit[u], y - depth)
  }
  for (const { kind, at } of props) protect(at, Math.ceil(frames[kind][2] / 2) + 4, 23)
  for (const { at, size } of fields) protect(at, 2 * size, size + 4)
  for (const { at } of neighbors) protect(at, 12, 13)
  for (const path of paths) sampleRoute(path, (x, y) => protect([x, y], 6, 7))
  for (let i = 1; i < WIDTH; i++) limit[i] = Math.min(limit[i], limit[i - 1] + 1)
  for (let i = WIDTH - 2; i >= 0; i--) limit[i] = Math.min(limit[i], limit[i + 1] + 1)
  for (let i = 0; i < WIDTH; i++) {
    const y = land.north[i]
    const inset = Math.round((120 - y) * 0.4)
    land.north[i] += Math.max(0, Math.min(inset, limit[i] - y))
    land.depth[i] = Math.round(land.depth[i] * 0.78)
  }
}
