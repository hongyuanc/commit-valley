import { coverAngle, dragonFlight, dragonPosition, type Orbit } from '../world/discovery'
import type { Mooring } from '../world/islets'
import { mix } from '../world/random'

export const flightFrames = 32

/** One extra orbit, timed to rejoin the village's normal flight exactly.
 * A raised ellipse carries the dragon behind the hill on the far pass.
 * In front, it dives to the rooftops and banks past the camera. */
export function flyby(orbit: Orbit, time: number, age: number, dock?: Mooring | null) {
  if (age <= 0 || age >= flightFrames) return dragonPosition(orbit, time)
  const u = orbit.center
  const f = age / flightFrames
  const turn = f * f * (3 - 2 * f)
  const phase = 2 * Math.PI * turn
  const lift = Math.sin(f * Math.PI) ** 1.4
  // Align the dive with the camera even when the opening gap is on the left.
  const align = (coverAngle - orbit.start) * lift
  const {
    angle,
    depth,
    x: home,
    height,
    bob,
  } = dragonFlight(orbit, time, phase + 0.57 * Math.sin(phase) + align)
  // Reserve the full swing of the moored airship on the return leg.
  const reach = dock ? dock.width / 2 + dock.sway + 38 : 0
  const left = dock && dock.at[0] < u ? dock.at[0] + reach : 49
  const right = dock && dock.at[0] > u ? dock.at[0] - reach : 511
  const turnX = mix(left, right, (1 + Math.cos(angle)) / 2)
  const x = Math.round(mix(home, turnX, lift))
  const arc = 90 + depth * (depth > 0 ? 151 : 64)
  const y = Math.round(mix(height, arc, lift) + bob)
  const near = Math.max(0, depth) * lift
  // Draw the intermediate depths on their own pixel grids. The whole
  // size classes still bound the sprite for collision and clearance.
  const returning = (orbit.scale - 1) * Math.max(0, 1 - lift / 0.26)
  const approaching = Math.max(0, Math.min(1, (near - 0.09) / 0.44))
  const close = Math.max(0, Math.min(1, (near - 0.53) / 0.31))
  const halfWidth = Math.round(17 * (1 + Math.max(returning, approaching + close)))
  return {
    x,
    y,
    behind: depth < 0,
    halfWidth,
    scale: Math.ceil(halfWidth / 17),
  }
}
