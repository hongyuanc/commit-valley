import type { Field, Point } from './model'
import { random } from './random'

/** The region isn't known until the market opens. All six landscapes
 * leave these two clearings dry, even before the first recorded day. */
export function foundingPlots(seed: number) {
  const rng = random(seed + 1107)
  const x = 332 + rng.int(-3, 3),
    y = 158 + rng.int(-3, 3)
  const buildings = {
    cottage: [x, y],
    cabin: [x + rng.int(36, 38), y + rng.int(10, 15)],
    tower: [rng.int(477, 481), rng.int(153, 159)],
    mill: [rng.int(62, 71), rng.int(134, 140)],
  } satisfies Record<string, Point>
  const wheat: Field = { at: [rng.int(74, 78), rng.int(175, 177)], size: 9, crop: 'wheat' }
  const greens: Field = { at: [x + rng.int(-5, 6), rng.int(201, 205)], size: 9, crop: 'greens' }
  return { buildings, wheat, greens }
}
