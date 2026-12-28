import { supported } from './foundations'
import { bank } from './land'
import { frontierRoads } from './frontier'
import type { Stats } from '../data/calendar'
import type { Path, Point } from './model'
import { clamp, random } from './random'
import type { Terrain } from './terrain'

/** The landing below the stair cut into the escarpment. */
export function stairFoot([x, y]: Point): Point {
  return [x - 26, y + 52]
}

// On the downstream shoulder the bank curves away from the mill's back
// corner. Leave the stone foundation ashore and the paddles in the race.
export function millDoor(land: Terrain): Point {
  const {
    bend: [, bend],
    center,
    radius,
  } = land.river!
  // Start with the original plot and move inland a pixel at a time.
  // If the bank turns too sharply try the next section downstream.
  for (let y = bend + 5; y <= bend + 12; y++) {
    for (let x = center[y] - radius[y] - 23; bank(land, x + 26, y + 3) < 0; x--) {
      if (supported(land, 'watermill', x, y)) return [x, y]
    }
  }
  throw new Error('No riverbank for the watermill')
}

/** Towns grow along the roads. Choose junctions from the surrounding terrain
 * before placing the buildings. Each bridge is its own walkable segment. */
export function routes(land: Terrain, seed: number, year: Pick<Stats, 'active'>) {
  const rng = random(seed + 16)
  const { seat, kind, crossings, north, south } = land
  const [hx, hy] = seat
  const main = (year.active >= 110 ? 7 : year.active >= 36 ? 5 : 3) + (kind === 'town' ? 1 : 0)
  const lane = Math.max(3, main - 2)
  const paths: Path[] = []
  const street = (width: number, ...points: Point[]) => {
    paths.push({
      width,
      points: points.map(([x, y]): Point => [x, clamp(y, north[x] + 8, south[x] - 8)]),
    })
  }
  if (land.young) paths.push(...frontierRoads(land, main, lane))
  else
    switch (kind) {
      case 'islands': {
        const [west, east] = crossings
        const [a, b] = west.from,
          [l, t] = west.to,
          [r, u] = east.from,
          [c, d] = east.to
        const below: Point = [hx - 8, hy + 37]
        street(main, west.to, [l + 17, t + 10], below, [r - 19, u + 12], east.from)
        street(lane, below, [hx - 13, hy + 17], seat)
        street(lane, west.from, [a - 24, b + 8], [a - 53, b - 2], [a - 67, b - 12], [31, b])
        street(lane, east.to, [c + 25, d - 14], [c + 48, d - 16], [c + 67, d - 2], [530, d])
        // Lay out the eastern spur before the first houses settle around it.
        street(3, [c + 25, d - 14], [c + 35, d + 4], [c + 51, d + 18])
        break
      }
      case 'lake': {
        const {
          at: [x, y],
          rx,
          ry,
        } = land.pool!
        const ring = Array.from({ length: 20 }, (_, i): Point => {
          const a = (i * Math.PI) / 10
          return [
            x + Math.round((rx + rng.int(27, 36)) * Math.cos(a)),
            y + Math.round((ry + rng.int(14, 20)) * Math.sin(a)),
          ]
        })
        street(main, ...ring, ring[0])
        street(lane, seat, ring[12])
        street(lane, ring[10], [hx - 28, y + 8], [Math.round((hx + 6) / 2), y - 5], [48, 151])
        street(lane, ring[0], [x + rx + 54, y - 14], [490, 144], [515, 158])
        if (year.active > 25) street(3, ring[3], [x + rx + 8, y + 39], [x + rx + 36, y + 27])
        break
      }
      case 'mountain': {
        const gate = stairFoot(seat)
        const turn: Point = [hx + rng.int(74, 101), rng.int(165, 178)]
        const bend: Point = [423, rng.int(145, 164)]
        street(
          main,
          [47, 161],
          [85, 154],
          [hx - 100, 172],
          [hx - 63, 170],
          gate,
          [hx + 9, 161],
          turn,
          [349, 152],
          bend,
          [461, 156],
          [505, 171],
        )
        street(lane, turn, [turn[0] + 17, 191], [343, 207], [397, 183], bend)
        street(3, gate, [gate[0] - 4, 178], [gate[0] + 23, 195], [turn[0] + 17, 191])
        break
      }
      case 'town': {
        const [x, y] = land.square!
        const west: Point = [x - 56, y],
          east: Point = [x + 56, y],
          top: Point = [x, y - 28],
          front: Point = [x, y + 28]
        const left: Point = [rng.int(105, 130), rng.int(138, 158)]
        const right: Point = [rng.int(416, 459), rng.int(140, 157)]
        street(
          main,
          [44, 147],
          left,
          [x - 101, y - 14],
          west,
          front,
          east,
          [x + 102, y - 12],
          right,
          [514, 152],
        )
        street(lane, west, top, east)
        street(lane, top, [x + 4, y - 39], seat)
        street(
          lane,
          front,
          [x - 7, y + 39],
          [x - 24, land.south[x - 24] - 14],
          [x - 26, land.south[x - 26] - 8],
        )
        street(lane, left, [x - 105, 113], [x - 61, 111], top)
        if (year.active > 20) {
          street(lane, left, [141, 186], [x - 94, 201], front)
          street(lane, front, [x + 62, 202], [410, 182], right)
        }
        break
      }
      case 'forest': {
        const {
          at: [x, y],
          rx,
          ry,
        } = land.pool!
        const mid: Point = [x + rx + 31, y - 6]
        const fork: Point = [hx - 39, 171]
        const east: Point = [rng.int(408, 442), rng.int(147, 165)]
        street(
          main,
          [50, 151],
          [x - rx - 29, y - 18],
          [x - 18, y - Math.round(ry) - 18],
          [x + rx, y - 33],
          mid,
          [x + rx + 57, 166],
          fork,
          [hx + 3, 157],
          [hx + 30, 172],
          east,
          [477, 142],
          [505, 155],
        )
        street(lane, fork, [hx - 37, 149], seat)
        street(3, east, [413, 186], [388, 201], [hx + 30, 172])
        if (year.active > 12)
          street(
            3,
            mid,
            [x + rx + 22, y + 21],
            [x + 4, y + Math.round(ry) + 17],
            [x - rx - 8, y + 20],
          )
        break
      }
      case 'river': {
        const [upper, lower] = crossings
        const [mx, my] = millDoor(land)
        const bend: Point = [rng.int(91, 120), rng.int(146, 161)]
        const junction: Point = [rng.int(323, 351), rng.int(149, 162)]
        const fork: Point = [rng.int(410, 441), rng.int(142, 158)]
        street(main, upper.to, [279, 120], junction, [hx + 26, 163], fork, [478, 136], [510, 158])
        street(lane, lower.to, [291, 191], [junction[0] - 13, 176], junction)
        street(lane, junction, [hx - 6, 128], seat)
        street(main, upper.from, bend, [119, 174], [lower.from[0] - 29, 181], lower.from)
        street(3, [45, 153], bend, [mx - 35, my + 1], [mx - 17, my + 6], [mx, my + 3])
        if (year.active > 17) street(lane, [291, 191], [347, 208], [394, 185], fork)
        break
      }
    }
  for (const crossing of crossings) {
    paths.push({ width: main, points: [crossing.from, crossing.to], crossing })
  }
  return paths
}
