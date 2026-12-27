import { WIDTH, HEIGHT, type World } from './model'
import { mix } from './random'

/** Curves are sampled into a distance map so the two sides of a road weather together. */
export function roads(world: Pick<World, 'paths'>) {
  const grid = new Float32Array(WIDTH * HEIGHT).fill(99)
  for (const { points, width } of world.paths) {
    for (let i = 1; i < points.length; i++) {
      const [x1, y1] = points[i - 1],
        [x2, y2] = points[i]
      const length = Math.ceil(Math.hypot(x2 - x1, y2 - y1))
      for (let j = 0; j <= length; j++) {
        const x = Math.round(mix(x1, x2, j / length))
        const y = Math.round(mix(y1, y2, j / length))
        for (let v = -width; v <= width; v++)
          for (let u = -width - 3; u <= width + 3; u++) {
            const a = (y + v) * WIDTH + x + u
            grid[a] = Math.min(grid[a], Math.hypot(u, v * 1.65) - width)
          }
      }
    }
  }
  return grid
}
