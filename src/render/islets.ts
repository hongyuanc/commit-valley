import { airshipPosition } from '../world/discovery'
import { outpostDoor, shelf, type Islet, type Mooring } from '../world/islets'
import type { World } from '../world/model'
import { grain, noise } from '../world/random'
import { frames, type Sprite } from '../art/atlas'
import { box, oval, line, surface, type Pen } from './pixels'
import { sheetFor } from './artwork'
import { colorsFor } from './colors'
import { shadow } from './shadows'
import { drawBridge, frontRail } from './bridges'

const shale = ['#392c46', '#64415a', '#85464b', '#b35d44', '#d4824b', '#e8a958']

function slab(p: Pen, isle: Islet, seed: number) {
  const {
    at: [x],
    radius: r,
  } = isle
  const { grass } = colorsFor(seed)
  for (let i = -r; i <= r; i++) {
    const u = x + i
    const { height, z } = shelf(isle, seed, u)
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

function quay(p: Pen, x: number, y: number) {
  // A short timber landing over the sheltered inlet.
  for (let j = 0; j <= 11; j++) {
    const u = x - 6 - Math.floor(j * 0.65)
    box(p, u, y + j, 13, 3, '#522d36')
    box(p, u + 1, y + j, 11, 1, j % 3 === 0 ? '#86412a' : j % 3 === 1 ? '#ffbd56' : '#e88636')
    if (j === 3 || j === 11)
      for (const dx of [0, 11]) {
        box(p, u + dx, y + j - 2, 3, 5, '#52303c')
        box(p, u + dx, y + j - 2, 2, 3, '#a65330')
        box(p, u + dx, y + j - 2, 2, 1, '#ffd47d')
      }
  }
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
    const [u, v] = outpostDoor(isle)
    const direction = Math.sign(x - u)
    const [a, b] = direction === 1 ? bridge.from : bridge.to
    slab(p, isle, region)
    for (let j = -2; j <= 2; j++)
      line(p, [a, b + j], [u, v + j + 2], Math.abs(j) === 2 ? '#d99d52' : '#ffcf89')
    drawBridge(p, bridge, true)
    frontRail(p, bridge)
    if (purpose === 'grove') {
      prop(p, mirrored, 'fir', x, y - 7)
      prop(p, mirrored, 'blossom', u, v + 4)
      prop(p, mirrored, 'rock', x + direction * 6, y + 8)
      continue
    }
    if (purpose === 'harbor') {
      oval(p, x, y + 11, 23, 8, '#c88b46')
      oval(p, x, y + 11, 22, 7, '#fff493')
      oval(p, x, y + 11, 21, 6, '#5ce0db')
      oval(p, x, y + 11, 18, 5, '#258ec1')
      prop(p, mirrored, 'fir', x - direction * 27, y - 1)
      prop(p, mirrored, 'pine', x - direction * 34, y + 1)
      quay(p, u, v)
      prop(p, mirrored, 'harbor', u, v)
      prop(p, mirrored, 'rock', x - direction * 24, y + 8)
      prop(p, mirrored, 'shrub', x + direction * 16, y + 7)
    } else if (purpose === 'campus') {
      // A flower-lined reading garden with room to walk from the bridge.
      prop(p, mirrored, 'blossom', x - direction * 28, y - 6)
      prop(p, mirrored, 'library', u, v)
      prop(p, mirrored, 'shrub', x - direction * 25, y + 5)
      oval(p, x + direction * 8, y + 11, 16, 6, '#518742')
      oval(p, x + direction * 8, y + 10, 15, 5, '#faeAB0')
      oval(p, x + direction * 8, y + 10, 13, 4, '#3988aa')
      oval(p, x + direction * 8, y + 11, 12, 3, '#64d6c8')
      for (const side of [-1, 1]) {
        for (let i = 0; i < 8; i++) {
          const a = x + direction * 8 + side * (16 - i)
          const b = y + 9 + i
          box(p, a, b, 4, 2, '#367042')
          box(p, a, b - 1, 3, 2, '#86b834')
          box(p, a + 1, b - 1, 1, 1, i % 2 ? '#ffe43f' : '#fa6081')
        }
      }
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
      prop(p, mirrored, 'fir', x - direction * 28, y - 2)
      prop(p, mirrored, summit, u, v)
      prop(p, mirrored, 'pine', x - direction * 33, y + 2)
      prop(p, mirrored, 'boulder', x - direction * 20, y + 8)
      prop(p, mirrored, 'shrub', x + direction * 18, y + 8)
      oval(p, x, y + 6, 10, 3, '#56dfd9')
      for (let j = 5; j <= 22; j++) {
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
    if (purpose === 'harbor' || purpose === 'campus') {
      for (let i = 0; i < 3; i++)
        box(p, x + 6 + i * 4 + Math.sin(t * Math.PI + i) * 2, y + 12 + (i % 2), 3, 1, '#e3fffb')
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
