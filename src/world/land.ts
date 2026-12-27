import { HEIGHT, WIDTH, type Land, type Point } from './model'
import { noise, mix, random } from './random'

function profile(stops: Point[], t: number) {
  for (let i = 1; i < stops.length; i++) {
    const [end, value] = stops[i]
    const [start, prev] = stops[i - 1]
    if (t <= end) return mix(prev, value, (t - start) / (end - start))
  }
  return stops[stops.length - 1][1]
}

const back: Point[] = [
  [15, 153],
  [28, 141],
  [55, 128],
  [78, 125],
  [103, 109],
  [146, 98],
  [164, 85],
  [199, 72],
  [227, 71],
  [269, 54],
  [307, 63],
  [350, 68],
  [365, 83],
  [403, 93],
  [457, 103],
  [482, 121],
  [518, 132],
  [545, 152],
]
const front: Point[] = [
  [15, 153],
  [27, 172],
  [52, 178],
  [78, 196],
  [110, 197],
  [139, 213],
  [168, 218],
  [185, 230],
  [233, 233],
  [273, 248],
  [304, 242],
  [340, 225],
  [385, 223],
  [419, 208],
  [463, 203],
  [492, 184],
  [525, 176],
  [545, 152],
]

/** One connected silhouette. Coarse changes shape the headlands, short waves chip the rock. */
export function makeLand(seed: number, quiet: number): Land {
  const rng = random(seed)
  const north: number[] = [],
    south: number[] = [],
    depth: number[] = []
  const jostle = (points: Point[]): Point[] =>
    points.map(([x, y], i) =>
      i === 0 || i === points.length - 1 ? [x, y] : [x + rng.int(-6, 6), y + rng.int(-4, 4)],
    )
  const top = jostle(back)
  const base = jostle(front)
  for (let x = 0; x < WIDTH; x++) {
    if (x < 15 || x > 545) {
      north.push(HEIGHT)
      south.push(0)
      depth.push(0)
      continue
    }
    const rough = (row: number) =>
      9 * noise(x / 16, row, seed) + 4 * noise(x / 4, row, seed) + 2 * noise(x / 2, row, seed) - 7
    const edge = Math.min(1, (x - 15) / 16, (545 - x) / 16)
    north.push(Math.round(profile(top, x) + rough(1) * edge))
    south.push(Math.round(profile(base, x) + rough(2) * edge))
    depth.push(Math.round(8 + edge * (12 + 14 * noise(x / 28, 4, seed) + rough(5))))
  }
  const crossing = rng.int(144, 164)
  const falls = rng.int(177, 195)
  const source = rng.int(164, 190)
  const course: Point[] = [
    [0, source],
    [102, source],
    [116, source + rng.int(-10, 1)],
    [136, crossing + 2],
    [155, crossing - 2],
    [167, crossing + rng.int(0, 12)],
    [189, falls + rng.int(-5, 14)],
    [201, falls + rng.int(-4, 10)],
    [224, falls],
    [HEIGHT, falls],
  ]
  const river: number[] = [],
    radius: number[] = []
  for (let y = 0; y < HEIGHT; y++) {
    let center = 0
    for (let j = -5; j <= 5; j++) center += profile(course, Math.max(0, y + j)) / 11
    river.push(Math.round(center + 2 * noise(y / 5, 7, seed) - 1))
    radius.push(
      Math.round(
        10 +
          5 * noise(y / 15, 9, seed) +
          Math.max(0, 1 - Math.abs(y - 126) / 15) * 6 +
          Math.max(0, 1 - Math.abs(y - 203) / 19) * 5,
      ),
    )
  }
  return {
    north,
    south,
    depth,
    river,
    radius,
    bridge: [river[151], 151],
    pond: [rng.int(399, 411), rng.int(177, 181)],
    poolSize: rng.int(28, 33) + Math.min(13, Math.round(Math.sqrt(quiet))),
  }
}

export function onLand(land: Land, x: number, y: number, margin = 0) {
  return y >= land.north[x] + margin && y <= land.south[x] - margin
}

/** Negative inside water, positive on shore. Scale y for a 2:1 pond. */
export function bank(land: Land, x: number, y: number) {
  const [px, py] = land.pond
  const d = Math.hypot(x - px, (y - py) * 2)
  const pond = d - land.poolSize + Math.sin(x / 8 + y / 4) * 3 + Math.sin(x / 5 - y / 7) * 2
  const stream = Math.max(95 - y, Math.abs(land.river[y] - x) - land.radius[y])
  return Math.min(pond, stream)
}
