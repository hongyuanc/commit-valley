import { airshipPosition } from '../world/discovery'
import type { Islet, Mooring } from '../world/islets'
import type { World } from '../world/model'
import { grain, noise } from '../world/random'
import { frames, type Sprite } from '../art/atlas'
import { box, oval, surface, type Pen } from './pixels'
import { sheetFor } from './artwork'
import { colorsFor } from './colors'
import { shadow } from './shadows'
import { drawBridge, frontRail } from './bridges'

const shale = ['#392c46', '#64415a', '#85464b', '#b35d44', '#d4824b', '#e8a958']

function slab(p: Pen, { at: [x, y], radius: r }: Islet, seed: number) {
  const { grass } = colorsFor(seed)
  for (let i = -r; i <= r; i++) {
    const u = x + i
    const height = Math.round(
      (r - Math.abs(i)) * 0.41 +
        Math.min(1, (r - Math.abs(i)) / 9) * (3 + 6 * noise(u / 13, 4, seed)),
    )
    const rise = Math.round(5 * noise(u / 7, 0, seed) + 3 * noise(u / 3, 19, seed) - 4)
    const z = y + rise
    const edge = z + height
    const depth = Math.min(
      296 - edge,
      Math.floor(3 + height * 0.61 + 12 * noise(u / 6, 1, seed) + 4 * noise(u / 2, 2, seed)),
    )
    for (let j = 0; j < depth; j++) {
      const column = Math.floor(
        3.4 * noise(u / 4, 12, seed) + grain(Math.floor(u / 3), Math.floor(j / 6), seed),
      )
      const index = Math.min(5, column + Number(i < 0) + Number(j < depth * 0.52))
      box(p, u, edge + j, 1, 1, j > depth - 3 ? shale[0] : shale[index])
    }
    const turf = Math.round(noise(u / 4, 5, seed) * 4)
    box(p, u, edge, 1, 3 + turf, '#4a733c')
    box(p, u, edge, 1, 1 + turf, '#72a536')
    if (turf === 4 && depth > 16) box(p, u, edge + 1, 1, depth - 6, '#608d34')
    for (let j = -height; j <= height; j++) {
      const n = 0.7 * noise(u / 10, (z + j) / 6, seed) + grain(u, z + j, seed) * 0.3
      box(p, u, z + j, 1, 1, j === height ? '#cfec68' : grass[Math.floor(6 * n)])
    }
  }
}

function prop(p: Pen, mirrored: boolean, kind: Sprite, x: number, y: number) {
  const [sx, sy, w, h] = frames[kind]
  shadow(p, { kind, at: [x, y] }, mirrored)
  p.drawImage(sheetFor(kind), sx, sy, w, h, x - Math.floor(w / 2), y - h, w, h)
}

/** Lower islands lie in front of the upper cliffs. Keep this inexpensive
 * static layer as a separate occluder for native SVG as well. */
export function foreground({ outposts, region, land, mirrored }: World) {
  if (!outposts.length) return
  const p = surface()
  for (const isle of outposts) {
    const {
      at: [x, y],
      purpose,
      bridge,
    } = isle
    slab(p, isle, region)
    drawBridge(p, bridge, true)
    frontRail(p, bridge)
    if (purpose === 'grove') {
      prop(p, mirrored, 'fir', x - 12, y)
      prop(p, mirrored, 'blossom', x + 3, y + 5)
      prop(p, mirrored, 'rock', x + 10, y + 8)
      continue
    }
    if (purpose === 'harbor') {
      oval(p, x - 6, y + 7, 25, 9, '#c88b46')
      oval(p, x - 6, y + 8, 24, 8, '#fff493')
      oval(p, x - 6, y + 8, 23, 7, '#5ce0db')
      oval(p, x - 6, y + 8, 18, 6, '#258ec1')
      prop(p, mirrored, 'fir', x + 20, y - 3)
      prop(p, mirrored, 'shrub', x - 27, y + 1)
      prop(p, mirrored, 'harbor', x + 1, y + 8)
      prop(p, mirrored, 'rock', x + 21, y + 9)
    } else {
      const summit: Sprite =
        land.kind === 'forest'
          ? 'treehouse'
          : land.kind === 'mountain'
            ? 'crag'
            : land.kind === 'river'
              ? 'ruins'
              : land.kind === 'town'
                ? 'inn'
                : land.kind === 'islands'
                  ? 'chapel'
                  : 'blossom'
      prop(p, mirrored, summit, x + 2, y - 1)
      prop(p, mirrored, 'fir', x - 21, y)
      prop(p, mirrored, 'pine', x + 29, y - 1)
      prop(p, mirrored, 'boulder', x - 11, y + 5)
      prop(p, mirrored, 'shrub', x + 19, y + 6)
      oval(p, x, y + 3, 12, 4, '#56dfd9')
      for (let j = 1; j <= 22; j++) {
        const d = Math.round(7 * Math.sin(j * 0.15))
        box(p, x + d - 10, y + j, 18, 1, '#fee6a5')
        box(p, x + d - 9, y + j, 16, 1, '#56dfd9')
        box(p, x + d - 5, y + j, 9, 1, '#1d9fcb')
      }
      for (let i = -9; i < 9; i++) {
        const length = 42 + Math.round(grain(i, 1, region) * 6) - Math.abs(i) * 0.85
        box(p, x + i - 2, y + 21, 1, Math.round(length - 20), i % 4 === 0 ? '#bbf9fc' : '#55d7e7')
        box(p, x + i - 2, y + 20, 1, 3, '#e0ffff')
      }
    }
  }
  return p.canvas
}

export function currents(p: Pen, posts: Islet[], t: number) {
  for (const {
    at: [x, y],
    purpose,
  } of posts) {
    if (purpose === 'grove') continue
    if (purpose === 'harbor') {
      for (let i = 0; i < 4; i++)
        box(p, x - 19 + i * 5 + Math.sin(t * Math.PI + i) * 2, y + 11 + (i % 3), 3, 1, '#e3fffb')
    } else {
      for (let i = 0; i < 13; i++) {
        const dx = ((i * 7) % 16) - 9
        const f = (t * 2 + i * 0.12) % 1
        box(p, x + dx, y + 21 + f * 21, 1, 3 + (i % 4), i % 3 === 0 ? '#279fd1' : '#e5ffff')
      }
      for (let i = 0; i < 12; i++) {
        const f = (t + i * 0.14) % 1
        oval(
          p,
          x - 2 + (i % 2 === 0 ? 1 : -1) * (2 + 13 * f),
          y + 49 - Math.sin(f * Math.PI) * (2 + (i % 5)),
          i % 2 ? 4 : 3,
          2,
          '#e5fafc',
        )
      }
    }
  }
}

export function airship(p: Pen, dock: Mooring, t: number) {
  const a = (t * Math.PI) / 6
  const [x, y] = airshipPosition(dock, t)
  const [u, v, w, h] = frames.airship
  const { width, height } = dock
  p.drawImage(sheetFor('airship'), u, v, w, h, x - width / 2, y - height, width, height)
  const flicker = Math.round((Math.abs(Math.sin(a * 13)) * 4 * width) / w)
  const fx = x + Math.round(width / 3),
    fy = y - Math.round((height * 11) / h)
  box(p, fx, fy, 2, 1, '#ffdb67')
  box(p, fx, fy - flicker, 1, flicker * 2 + 1, '#ffe076')
}
