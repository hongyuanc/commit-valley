import type { Terrain } from './terrain'

export function onLand(land: Terrain, x: number, y: number, margin = 0) {
  return y >= land.north[x] + margin && y <= land.south[x] - margin
}

/** Signed distance is negative inside water. */
export function bank({ pool, river }: Terrain, x: number, y: number) {
  if (pool) {
    const [u, v] = pool.at
    return (
      Math.hypot(x - u, ((y - v) * pool.rx) / pool.ry) -
      pool.rx +
      Math.sin(x / 8 + y / 4) * 3 +
      Math.sin(x / 5 - y / 7) * 2
    )
  }
  if (river) return Math.max(river.source[1] - y, Math.abs(river.center[y] - x) - river.radius[y])
  return 100
}

// Trace the vertical cascade to open water, leaving room for the foam
// along the irregular north shore. Coordinates are in unreflected space.
export function springDrop(land: Terrain) {
  if (!land.pool || land.kind !== 'lake' || land.young) return 0
  const [x, y] = land.peaks[0]
  let v = y
  while (v < land.pool.at[1] && bank(land, x, v) > -8) v++
  return v - y
}

/** Leave room for the stairs, dock, town square and bridgeheads. */
export function reserved(land: Terrain, x: number, y: number, pad = 0) {
  if (land.landings?.some(([u, v]) => Math.abs(x - u) < 13 + pad && Math.abs(y - v) < 9 + pad))
    return true
  if (land.fire && Math.abs(x - land.fire[0]) + 2 * Math.abs(y - land.fire[1]) < 18 + pad)
    return true
  if (land.fire && Math.abs(x - land.fire[0] - 15) + 2 * Math.abs(y - land.fire[1] - 9) < 13 + pad)
    return true
  if (!land.young && land.kind === 'mountain') {
    const [a, b] = land.seat
    const offset = Math.abs(x - a)
    if (offset < 98 + pad && y < b + 52 - offset * 0.31 + pad && y > b - 24 - pad) return true
  }
  if (land.square) {
    const [a, b] = land.square
    if (Math.abs(x - a) + Math.abs(y - b) * 2 < 74 + pad) return true
    if (Math.abs(x - a) < 68 + pad && Math.abs(y - b) < 25 + pad) return true
    if (y > land.south[x] - 15 - pad) return true
    if (Math.abs(x - a + 26) < 32 + pad && y > land.south[x] - 33 - pad) return true
  }
  if (land.pool) {
    const {
      at: [cx, cy],
      rx,
    } = land.pool
    if (Math.abs(Math.abs(x - cx) - rx) < 10 + pad && Math.abs(y - cy) < 11 + pad) return true
  }
  for (const { from, to } of land.crossings) {
    if (
      x >= from[0] - 6 - pad &&
      x <= to[0] + 6 + pad &&
      y >= Math.min(from[1], to[1]) - 9 - pad &&
      y <= Math.max(from[1], to[1]) + 11 + pad
    )
      return true
  }
  return false
}

export function dry(land: Terrain, x: number, y: number, margin = 2) {
  return onLand(land, x, y, margin) && bank(land, x, y) > margin
}
