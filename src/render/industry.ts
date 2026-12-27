import { bank } from '../world/land'
import type { Land } from '../world/model'
import { grain, random } from '../world/random'
import { box, line, oval, type Pen } from './pixels'

const hull = ['#151634', '#212142', '#302e54', '#47416b', '#655887', '#8a79b4']
const glow = ['#ff6caa', '#2ef6fe', '#ffba57']

/** One cross-section of a floating dock. Layers follow the actual rim,
 * with pilings, ribbed vents and warning lights built into the thickness. */
export function bulkhead(p: Pen, x: number, y: number, depth: number, seed: number) {
  if (depth <= 0) return
  const panel = Math.floor((x + (seed % 23)) / 23)
  const i = (x + (seed % 23)) % 23
  const lit = grain(panel, 1, seed)
  const led = glow[panel % 3]
  const end = y + depth
  const top = y + Math.min(7, depth)
  const seam = i === 0 || i === 1 || i === 22
  box(p, x, y + 1, 1, depth, hull[0])
  if (depth > 7) {
    box(p, x, top, 1, depth - 7, hull[seam ? 1 : lit > 0.5 ? 3 : 2])
    if (i === 2 || i === 3 || i === 21) box(p, x, top, 1, depth - 8, hull[i === 2 ? 4 : 1])
    if (depth > 14 && i >= 6 && i < 19) {
      if (lit < 0.36) {
        // Pressed-steel louvres.
        for (let k = 0; k < Math.min(10, depth - 10); k += 2)
          box(p, x, top + 2 + k, 1, 1, k === 0 ? hull[4] : hull[0])
      } else if (lit < 0.7) {
        const band = (i + panel) % 6
        box(p, x, top + 2, 1, 5, hull[1])
        if (band > 1) box(p, x, top + 3, 1, 2, band === 2 ? '#fff7b3' : led)
        if (depth > 22 && i % 7 === 0) box(p, x, top + 9, 1, depth - 18, hull[4])
      } else {
        box(p, x, top + 2, 1, 4, hull[1])
        for (let k = 0; k < 4; k++) if ((i + k) % 6 < 3) box(p, x, top + 2 + k, 1, 1, '#d8833a')
      }
    }
    if (depth > 13) box(p, x, end - 3, 1, 2, hull[1])
  }
  box(p, x, y + 1, 1, Math.min(3, depth), seam ? hull[2] : hull[4])
  if (depth >= 5 && i > 2 && i < 20) box(p, x, y + 3, 1, 1, lit > 0.38 ? led : hull[5])
  if (depth >= 6 && i > 2 && i < 20 && lit > 0.38) box(p, x, y + 4, 1, 1, led + '55')
  if (depth > 8 && (i === 4 || i === 19)) box(p, x, top, 1, 1, hull[5])
}

export function deckPlate(x: number, y: number, seed: number, tones: string[]) {
  // The two tile axes have slopes +1/2 and -1/2 on screen.
  const a = x + 2 * y,
    b = x - 2 * y + 640
  const u = a % 32,
    v = b % 32
  const g = grain(Math.floor(a / 32), Math.floor(b / 32), seed)
  if (u < 2 || v < 2) return tones[0]
  if (u === 2 || v === 2) return tones[4]
  if ((u === 5 || u === 27) && (v === 5 || v === 27)) return tones[1]
  if (g < 0.1 && u > 8 && u < 22 && v > 8 && v < 22 && v % 4 < 2) return tones[0]
  return tones[1 + Math.floor(g * 2.8)]
}

export function conduit(x: number, y: number, distance: number, upgraded: boolean) {
  if (distance > -0.6) return distance > 0 ? '#272345' : upgraded ? '#54d8df' : '#ce8140'
  if (upgraded) {
    if ((x - 2 * y) % 19 === 0 || (x + 2 * y) % 25 === 0) return '#5c5b8c'
    return (x + y) % 13 === 0 ? '#9998bd' : '#898ab4'
  }
  return (x + 2 * y) % 6 === 0 ? '#57577c' : '#777ba4'
}

/** Slack between two actual mounting points. Reject spans that cross
 * water, holes or the frame boundary. */
export function cables(p: Pen, land: Land, seed: number) {
  const rng = random(seed + 301)
  for (let x = rng.int(19, 52); x < 505; x += rng.int(55, 86)) {
    const w = rng.int(24, 42),
      drop = rng.int(11, 20)
    const left = land.south[x] + 8,
      right = land.south[x + w] + 8
    if (Math.abs(left - right) > 15) continue
    const points: Array<[number, number]> = []
    for (let i = 0; i <= w; i++) {
      const u = x + i,
        t = i / w
      const v = Math.round(left + (right - left) * t + 4 * t * (1 - t) * drop)
      if (!land.depth[u] || v > 286 || v < land.south[u] + 5 || bank(land, u, land.south[u]) < 1)
        break
      points.push([u, v])
    }
    if (points.length !== w + 1) continue
    for (let i = 0; i <= w; i++) {
      const [u, v] = points[i]
      const sag = Math.round(Math.sin((i * Math.PI) / w) * 5)
      box(p, u, v + sag, 1, 1, '#191432')
      box(p, u, v - 1, 1, 3, '#141632')
      box(p, u, v - 1, 1, 1, '#513f79')
    }
    for (const [u, v] of [points[0], points[w]]) {
      box(p, u - 1, v - 2, 3, 4, '#1c1835')
      box(p, u - 1, v - 2, 2, 1, '#fa9a50')
    }
  }
}

export function turbine(p: Pen, x: number, y: number, t: number, water = false) {
  const r = water ? 11 : 23
  if (water) {
    oval(p, x, y, r + 2, r + 2, '#14132f')
    oval(p, x, y, r + 1, r + 1, '#6470af')
    oval(p, x, y, r, r, '#1b2252')
  }
  const count = water ? 6 : 3
  for (let i = 0; i < count; i++) {
    const a = 2 * Math.PI * (i / count + (t * (water ? 4 : 2)) / 12)
    const cos = Math.cos(a),
      sin = Math.sin(a)
    for (let j = 1; j <= r; j++) {
      const u = x + j * cos,
        v = y + j * sin
      line(p, [u - sin, v + cos], [u + 3 * sin, v - 3 * cos], '#161533')
      line(
        p,
        [u, v],
        [u + 2 * sin, v - 2 * cos],
        water ? '#477ec8' : j > r - 4 ? '#ec3d87' : '#888dc9',
      )
      box(p, u, v, 1, 1, water ? '#67f6fe' : j > r - 4 ? '#ff94c2' : '#d0d9ff')
    }
  }
  oval(p, x, y, 4, 4, '#1c1a3b')
  oval(p, x, y, 3, 3, '#595698')
  oval(p, x, y, 2, 2, '#16edff')
  box(p, x - 1, y - 1, 2, 2, '#ebffff')
}
