import type { Point } from './model'
import { clamp, mix } from './random'
import type { Crossing } from './terrain'

/** One curve for the walkway, rails, feet and Chronicle pin. Limit the
 * arch or sag on a short span so the landings are always walkable. */
export function deck({ from: [x, y], to: [u, v], style, surface }: Crossing, t: number): Point {
  const bend =
    surface === 'stone'
      ? -6
      : surface === 'rock'
        ? style === 'rope'
          ? 2
          : 0
        : style === 'rope'
          ? 6
          : -4
  const sag = clamp(bend, -(u - x) / 11, (u - x) / 11)
  return [mix(x, u, t), mix(y, v, t) + sag * 4 * t * (1 - t)]
}

/** The map projects ground depth at half the horizontal scale. Rotate
 * a perpendicular to the road in ground space, then project it back. */
export function span(bridge: Crossing) {
  const [x, y] = bridge.from
  const length = bridge.to[0] - x
  const depth = 2 * (bridge.to[1] - y)
  const distance = Math.hypot(length, depth)
  const skew = -Math.round((11 * depth) / distance)
  const width = Math.max(3, Math.round((5.5 * length) / distance))

  function edge(i: number, side: number): Point {
    const [u, v] = deck(bridge, i / length)
    return [Math.round(u) + side * skew, Math.round(v) + side * width]
  }

  // Intersect one screen column with both rails and clip it at the
  // slanted end boards. A single filled interval cannot leave pinholes.
  function column(u: number) {
    const i = u - x
    const start = skew ? clamp((i - (skew > 0 ? length : 0)) / skew, -1, 1) : -1
    const end = skew ? clamp((i - (skew > 0 ? 0 : length)) / skew, -1, 1) : 1
    const at = (side: number) => {
      const z = deck(bridge, (i - side * skew) / length)[1]
      return Math.round(z + side * width)
    }
    const top = at(start),
      bottom = at(end)
    return { top, bottom, start, end }
  }
  return {
    length,
    skew,
    width,
    edge,
    column,
    left: x - Math.abs(skew),
    right: x + length + Math.abs(skew),
  }
}
