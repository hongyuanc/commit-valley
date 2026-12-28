import { frames } from '../art/atlas'
import { dry, reserved } from './land'
import { WIDTH, type Field, type Prop } from './model'
import { random } from './random'
import type { Terrain } from './terrain'

/** Extend the original fields into dry clearings. Survey the largest road
 * widths and future doorsteps once, independently of the current harvest. */
export function farms(
  land: Terrain,
  grid: Float32Array,
  props: Prop[],
  wheat: Field,
  greens: Field,
  seed: number,
) {
  const fields = [wheat, greens]
  const rng = random(seed + 142)
  const capacity =
    land.kind === 'islands' || land.kind === 'town' ? 2 : land.kind === 'forest' ? 3 : 4
  function free(x: number, y: number) {
    return dry(land, x, y, 3) && grid[y * WIDTH + x] > 1 && !reserved(land, x, y, 2)
  }
  function fits(x: number, y: number, r: number) {
    if (!free(x, y)) return false
    if (
      fields.some(
        ({ at: [u, v], size }) => Math.abs(x - u) + 2 * Math.abs(y - v) < 2 * (size + r) + 4,
      )
    )
      return false
    for (const {
      at: [u, v],
      kind,
    } of props) {
      const [, , w, h] = frames[kind]
      const dy = v > y ? Math.max(0, v - y - h * 0.72) : Math.max(0, y - v - 3)
      if (Math.abs(x - u) + dy * 2 < r * 2 + w * 0.36) return false
    }
    for (let j = -r; j <= r; j++) {
      const d = (r - Math.abs(j)) * 2
      if (!free(x - d, y + j) || !free(x + d, y + j)) return false
    }
    return true
  }
  const plots = Array.from({ length: 520 }, () => ({ x: rng.int(31, 529), y: rng.int(104, 234) }))
  for (let i = 2; i < capacity; i++) {
    let best: Field | undefined,
      score = -Infinity
    const aim = rng.int(10, 13)
    for (const { x, y } of plots) {
      if (!fits(x, y, 7)) continue
      let size = 7
      while (size < aim && fits(x, y, size + 1)) size++
      const near = Math.hypot(x - wheat.at[0], (y - wheat.at[1]) * 1.6)
      const cost = size * 6 - Math.abs(y - 185) * 0.2 - Math.min(near, 240) * 0.68 + rng.next() * 8
      if (cost > score) {
        score = cost
        best = { at: [x, y], size, crop: i === 2 ? 'pumpkins' : 'wheat' }
      }
    }
    if (!best) break
    fields.push(best)
  }
  return fields
}
