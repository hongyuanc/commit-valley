import { dragonPosition } from '../world/discovery'
import type { Point } from '../world/model'
import type { Mooring } from '../world/islets'
import { mix } from '../world/random'

export const flightFrames = 32

/** One extra orbit, timed to rejoin the village's normal flight exactly.
 * A raised ellipse carries the dragon behind the hill on the far pass.
 * In front, it dives to the rooftops and banks past the camera. */
export function flyby([u, v]: Point, time: number, age: number, dock?: Mooring | null) {
  if (age <= 0 || age >= flightFrames) return { ...dragonPosition([u, v], time), scale: 1 }
  const f = age / flightFrames
  const turn = f * f * (3 - 2 * f)
  const phase = 2 * Math.PI * turn
  const angle = (time * Math.PI) / 6 + 0.42 + phase + 0.57 * Math.sin(phase)
  const depth = Math.sin(angle)
  const lift = Math.sin(f * Math.PI) ** 1.4
  // Reserve the full swing of the moored airship on the return leg.
  const reach = dock ? dock.width / 2 + dock.sway + 38 : 0
  const left = dock && dock.at[0] < u ? dock.at[0] + reach : 49
  const right = dock && dock.at[0] > u ? dock.at[0] - reach : 511
  const radius = mix(Math.min(108, u - 23, 537 - u), (right - left) / 2, lift)
  const x = Math.round(mix(u, (left + right) / 2, lift) + radius * Math.cos(angle))
  const orbit = Math.max(32, Math.min(37, v - 86)) + 10 * depth
  const arc = 90 + depth * (depth > 0 ? 151 : 64)
  const y = Math.round(mix(orbit, arc, lift) + 2 * Math.sin(time * Math.PI * 3))
  const near = Math.max(0, depth) * lift
  return { x, y, behind: depth < 0, scale: near > 0.53 ? 3 : near > 0.09 ? 2 : 1 }
}
