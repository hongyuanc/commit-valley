import { WIDTH, HEIGHT, type World, type Point, type Path } from './model'
import { mix } from './random'
import { deck } from './bridges'

// Trim each bend a few pixels back from the corner. The endpoints stay at the doors.
function roundBends(points: Point[]) {
  const route = [points[0]]
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i]
    const toward = ([u, v]: Point): Point => {
      const amount = Math.min(0.26, 8 / Math.max(1, Math.hypot(u - x, v - y)))
      return [mix(x, u, amount), mix(y, v, amount)]
    }
    const [ax, ay] = toward(points[i - 1])
    const [bx, by] = toward(points[i + 1])
    route.push([ax, ay], [(ax + 2 * x + bx) / 4, (ay + 2 * y + by) / 4], [bx, by])
  }
  route.push(points.at(-1)!)
  return route
}

/** Walkers and painted roads follow the same curve and the same bridge deck. */
export function routeShape({ points, crossing }: Path) {
  return crossing
    ? Array.from({ length: 17 }, (_, i) => deck(crossing, i / 16))
    : roundBends(points)
}

export function sampleRoute(path: Path, visit: (x: number, y: number) => void) {
  const points = routeShape(path)
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i - 1],
      [x2, y2] = points[i]
    const length = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1)))
    for (let j = 0; j <= length; j++) {
      visit(Math.round(mix(x1, x2, j / length)), Math.round(mix(y1, y2, j / length)))
    }
  }
}

/** Curves are sampled into a distance map so the two sides of a road weather together. */
export function roads(world: Pick<World, 'paths'>) {
  const grid = new Float32Array(WIDTH * HEIGHT).fill(99)
  for (const path of world.paths) pave(grid, path)
  return grid
}

export function pave(grid: Float32Array, path: Path, clear?: (x: number, y: number) => boolean) {
  const { width } = path
  sampleRoute(path, (x, y) => {
    for (let v = -width; v <= width; v++)
      for (let u = -width - 3; u <= width + 3; u++) {
        if (clear && !clear(x + u, y + v)) continue
        const a = (y + v) * WIDTH + x + u
        grid[a] = Math.min(grid[a], Math.hypot(u, v * 1.65) - width)
      }
  })
}
