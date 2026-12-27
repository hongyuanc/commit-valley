import type { Sprite } from '../art/atlas'
import { foundations } from '../art/foundations'
import { dry } from './land'
import { HEIGHT, type Point } from './model'
import type { Terrain } from './terrain'

/** Test each column where the walls actually meet the ground. A building
 * on an isometric diagonal can sit safely at its front door while an entire
 * back corner hangs in the sky. Protect the rim and a border of turf. */
export function supported(land: Terrain, kind: Sprite, x: number, y: number) {
  const edge = foundations[kind]
  if (!edge) return true
  const start = x + edge[0]
  const end = start + edge.length - 2
  const turf = edge.length > 38 ? 5 : 3
  if (!dry(land, start - 2, y - edge[1], turf) || !dry(land, end + 2, y - edge.at(-1)!, turf))
    return false
  for (let i = 1; i < edge.length; i++) {
    const u = start + i - 1
    const v = y - edge[i]
    if (!dry(land, u, v, turf) || !dry(land, u, v - 1, turf)) return false
  }
  return true
}

/** The central hill and the first tiny shelves have fixed plots. Give
 * those plots a gently sloping back bank before surveying the other lots. */
export function hillside(north: number[], kind: Sprite, [x, y]: Point) {
  const [start, ...edge] = foundations[kind]!
  const back = y - Math.max(...edge) - 7
  const first = x + start - 2,
    last = first + edge.length + 3
  for (let u = first - 12; u <= last + 12; u++) {
    if (north[u] === HEIGHT) continue
    const shoulder = Math.max(0, first - u, u - last)
    north[u] = Math.min(north[u], back + Math.floor(shoulder * 1.5))
  }
}
