import { dragonPosition, type Orbit } from '../world/discovery'
import { mix } from '../world/random'
import { FPS } from './ambient'

export const flightFrames = 3 * FPS

/** The replay approaches the cover position, then makes one round trip.
 * Keep both legs equally long even when the cover is far off center. */
export function flyby(orbit: Orbit, time: number, age?: number) {
  if (age === undefined || age >= flightFrames) return dragonPosition(orbit, time)
  if (age <= 0) return dragonPosition(orbit, age / FPS)
  const home = dragonPosition(orbit, 0)
  // Bank at the far end of the village orbit, inside the floating islands.
  // Even a small dragon needs the elder's clearance as it approaches.
  const radius = orbit.radius - (orbit.scale === 1 ? 18 : 0)
  const east = home.x < orbit.center
  const turn = orbit.center + (east ? radius : -radius)
  const phase = (age / flightFrames) * Math.PI
  const across = Math.sin(phase) ** 2
  const outbound = age < flightFrames / 2
  const x = Math.round(mix(home.x, turn, across))

  // Dive close to the viewer, bank, then take a higher arc back over the roofs.
  const swoop = Math.sin(2 * phase) ** 2
  const base = mix(17 * home.scale, 17, across)
  const halfWidth = Math.round(mix(base, outbound ? 51 : 34, swoop))
  const scale = Math.ceil(halfWidth / 17)
  const height = mix(mix(home.y, 40, across), outbound ? 192 : 43, swoop)
  const y = Math.max(19 * scale, Math.round(height + 2 * Math.sin(time * Math.PI * 3)))
  return { x, y, returning: outbound === east, halfWidth, scale }
}
