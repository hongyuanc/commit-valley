/** A stable seed with independent streams for geography, settlement and detail. */
export function hash(value: string) {
  let n = 2166136261
  for (let i = 0; i < value.length; i++) n = Math.imul(n ^ value.charCodeAt(i), 16777619)
  return n >>> 0
}

export function random(seed: number) {
  let state = seed
  const next = () => {
    let n = (state = (state + 0x6d2b79f5) | 0)
    n = Math.imul(n ^ (n >>> 15), n | 1)
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61)
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296
  }
  return {
    next,
    int: (min: number, max: number) => min + Math.floor(next() * (max - min + 1)),
    pick: <T>(items: readonly T[]): T => items[Math.floor(next() * items.length)],
  }
}

export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t

// Position-dependent noise keeps details stable even if we add another tree.
export function grain(x: number, y: number, seed: number) {
  let n = Math.imul(x, 0x1f1f1f1f) ^ Math.imul(y, 0x7a143589) ^ seed
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

export function noise(x: number, y: number, seed: number) {
  const a = Math.floor(x)
  const b = Math.floor(y)
  const u = x - a
  const v = y - b
  return mix(
    mix(grain(a, b, seed), grain(a + 1, b, seed), u),
    mix(grain(a, b + 1, seed), grain(a + 1, b + 1, seed), u),
    v,
  )
}
