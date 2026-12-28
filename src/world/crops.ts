import { frames } from '../art/atlas'
import type { Progress } from './progression'
import { dry, reserved } from './land'
import { WIDTH, type Field, type Prop } from './model'
import { random } from './random'
import type { Terrain } from './terrain'

/** Fit diamonds into clearings. Inspect the whole perimeter since a corner
 * test alone can miss a bend in the river or a narrow causeway. */
export function farms(
  land: Terrain,
  grid: Float32Array,
  props: Prop[],
  { earned, scores }: Progress,
  seed: number,
) {
  const fields: Field[] = []
  const crops: Field['crop'][] = []
  if (earned.wheat) crops.push('wheat')
  if (earned.garden) crops.push('greens')
  if (earned.orchard) crops.push('pumpkins')
  if (scores.weeks >= 20) crops.push('wheat')
  const rng = random(seed + 142)
  const count = crops.length
  const capacity =
    land.kind === 'islands' || land.kind === 'town' ? 2 : land.kind === 'forest' ? 3 : 4
  const mill = props.find((p) => p.kind === 'mill')?.at ?? props.find((p) => p.kind === 'barn')?.at
  const home = props.find((p) => p.kind === 'cottage')?.at

  function free(x: number, y: number) {
    return dry(land, x, y, 3) && grid[y * WIDTH + x] > 1 && !reserved(land, x, y, 2)
  }
  function fits(x: number, y: number, r: number) {
    if (!free(x, y)) return false
    if (land.square && Math.abs(x - land.square[0]) < 132) return false
    if (
      fields.some(
        ({ at: [u, v], size }) => Math.abs(u - x) + 2 * Math.abs(v - y) < 2 * (size + r) + 4,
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
  for (let i = 0; i < Math.min(count, capacity); i++) {
    let best: Field | undefined,
      score = -Infinity
    const crop = crops[i]
    // Wheat belongs to the mill, kitchen beds to the cottage. Later
    // fields extend the harvest instead of scattering over the map.
    const anchor = crop === 'greens' ? home : (fields[0]?.at ?? mill)
    const aim = i === 0 && scores.active >= 40 ? 15 : rng.int(10, 13)
    for (const { x, y } of plots) {
      if (!fits(x, y, 7)) continue
      let r = 7
      while (r < aim && fits(x, y, r + 1)) r++
      const near = anchor ? Math.hypot(x - anchor[0], (y - anchor[1]) * 1.6) : 0
      const behindMill = i === 0 && mill && y < mill[1] ? 22 : 0
      const cost =
        r * 6 - behindMill - Math.abs(y - 185) * 0.2 - Math.min(near, 240) * 0.68 + rng.next() * 8
      if (cost > score) {
        score = cost
        best = { at: [x, y], size: r, crop }
      }
    }
    // On a crowded harbor the sampled lots can all be spoken for. Search
    // for a small kitchen plot before conceding any of the earned crops.
    if (!best && i < 2) {
      for (let y = 111; y <= 229; y += 4)
        for (let x = 28; x <= 532; x += 5) {
          if (!fits(x, y, 5)) continue
          let size = 5
          while (size < aim && fits(x, y, size + 1)) size++
          const value = size * 12 - Math.abs(y - 179) * 0.27
          if (value > score) {
            best = { at: [x, y], size, crop }
            score = value
          }
        }
    }
    if (!best) break
    fields.push(best)
  }
  return fields
}
