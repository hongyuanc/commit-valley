import { escarpment, groundColors, terrainTone } from './wilds'
import { regionalSprite } from './trades'
import { townhouse } from './townhouses'
import { bulkhead, deckPlate } from './industry'
import type { Theme } from '../world/themes'
import { airshipPosition } from '../world/discovery'
import { outpostDoor, shelf, type Islet, type Shelf, type Mooring } from '../world/islets'
import type { World } from '../world/model'
import { grain, noise } from '../world/random'
import { frames, type Sprite } from '../art/atlas'
import { box, oval, line, surface, type Pen } from './pixels'
import { sheetFor } from './artwork'
import { colorsFor } from './colors'
import { shadow } from './shadows'
import { plot, type Plot, type Support } from './plots'
import { jetty, landing } from './landings'
import { footing, trim } from './footing'
import { abutment, drawBridge, frontRail } from './bridges'

const shale = ['#392c46', '#64415a', '#85464b', '#b35d44', '#d4824b', '#e8a958']

export function slab(p: Pen, isle: Shelf, seed: number, theme: Theme, biome: World['biome']) {
  const {
    at: [x],
    radius: r,
  } = isle
  const { grass } = colorsFor(seed, theme)
  for (let i = -r; i <= r; i++) {
    const u = x + i
    const { height, z } = shelf(isle, seed, u)
    const edge = z + height
    const depth = Math.min(
      296 - edge,
      isle.purpose === 'spring' ? height + 2 : 'mast' in isle ? height + 1 : 296,
      Math.floor(3 + height * 0.61 + 12 * noise(u / 6, 1, seed) + 4 * noise(u / 2, 2, seed)),
    )
    if (theme === 'neon') {
      bulkhead(p, u, edge, depth, seed)
      for (let j = -height; j <= height; j++)
        box(p, u, z + j, 1, 1, j === height ? '#828abe' : deckPlate(u, z + j, seed, grass))
      continue
    }
    if (biome !== 'vale') {
      escarpment(p, biome, u, edge, depth, seed, Number(i < 0))
      for (let j = -height; j <= height; j++) {
        const n = noise(u / 10, (z + j) / 6, seed)
        box(p, u, z + j, 1, 1, groundColors(biome, theme)[terrainTone(biome, u, z + j, seed, n)])
      }
      continue
    }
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

export function prop(p: Pen, world: World, kind: Sprite, x: number, y: number, lot?: Plot) {
  const { theme, mirrored } = world
  const [sx, sy, w, h] = frames[kind]
  const site = { kind, at: [x, y] as const }
  shadow(p, site, mirrored, theme, lot)
  if (lot) footing(p, world, lot)
  const house =
    regionalSprite(world, site, lot) ?? townhouse(kind, theme, world.region, world.mirrored)
  if (house) p.drawImage(house, x - Math.floor(w / 2), y - h)
  else p.drawImage(sheetFor(kind, theme), sx, sy, w, h, x - Math.floor(w / 2), y - h, w, h)
  if (lot) trim(p, world, lot)
}

const retreats: Record<World['land']['kind'], Sprite> = {
  forest: 'treehouse',
  mountain: 'inn',
  river: 'ruins',
  town: 'inn',
  islands: 'chapel',
  lake: 'blossom',
}

// Paint the water before the shore works so that steps and pilings
// interrupt the waterline instead of being cut off by it.
function inlet(
  p: Pen,
  { at: [x, y], purpose }: Islet,
  direction: number,
  theme: Theme,
  region: number,
) {
  const neon = theme === 'neon'
  if (purpose === 'harbor') {
    oval(p, x, y + 11, 23, 8, neon ? '#242348' : '#c88b46')
    oval(p, x, y + 11, 22, 7, neon ? '#73eafe' : '#fff493')
    oval(p, x, y + 11, 21, 6, '#5ce0db')
    oval(p, x, y + 11, 18, 5, '#258ec1')
  } else if (purpose === 'campus') {
    oval(p, x + direction * 8, y + 11, 16, 6, neon ? '#27294b' : '#518742')
    oval(p, x + direction * 8, y + 10, 15, 5, neon ? '#53bef9' : '#faeab0')
    oval(p, x + direction * 8, y + 10, 13, 4, '#3988aa')
    oval(p, x + direction * 8, y + 11, 12, 3, '#64d6c8')
    for (const side of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        const a = x + direction * 8 + side * (16 - i)
        const b = y + 9 + i
        box(p, a, b, 4, 2, neon ? '#283052' : '#367042')
        box(p, a, b - 1, 3, 2, neon ? '#2f86b2' : '#86b834')
        box(p, a + 1, b - 1, 1, 1, i % 2 ? '#ffe43f' : '#fa6081')
      }
    }
  } else if (purpose === 'cascade') {
    oval(p, x, y + 6, 10, 3, '#56dfd9')
    for (let j = 5; j <= 22; j++) {
      const d = Math.round(7 * Math.sin(j * 0.15))
      box(p, x + d - 10, y + j, 18, 1, neon ? '#273052' : '#fee6a5')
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

/** Lower islands lie in front of the upper cliffs. Keep this inexpensive
 * static layer as a separate occluder for native SVG as well. */
export function foreground(world: World) {
  const { outposts, region, land, theme } = world
  const neon = theme === 'neon'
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
    const end = direction === 1 ? bridge.from : bridge.to
    const [a, b] = end
    const solid: Support = (px, py) => {
      if (Math.abs(px - x) > isle.radius) return false
      const { height, z } = shelf(isle, region, px)
      return Math.abs(py - z) < height
    }
    slab(p, isle, region, theme, world.biome)
    inlet(p, isle, direction, theme, region)
    const kind: Sprite =
      purpose === 'cascade'
        ? retreats[land.kind]
        : purpose === 'campus'
          ? 'library'
          : purpose === 'harbor'
            ? 'harbor'
            : 'blossom'
    const lot = plot({ kind, at: [u, v] }, theme, solid)
    if (lot?.rise) {
      landing(p, lot, end, theme)
      if (purpose === 'harbor') jetty(p, lot, isle.at, theme)
    } else {
      for (let j = -2; j <= 2; j++)
        line(
          p,
          [a, b + j],
          [u, v + j + 2],
          neon
            ? Math.abs(j) === 2
              ? '#59e5ef'
              : '#8589ae'
            : Math.abs(j) === 2
              ? '#d99d52'
              : '#ffcf89',
        )
    }
    abutment(p, bridge, theme, end, solid)
    drawBridge(p, bridge, theme, true, land.young ? undefined : world.identity)
    frontRail(p, bridge, theme)
    if (purpose === 'grove') {
      prop(p, world, 'fir', x, y - 7)
      prop(p, world, 'blossom', u, v + 4)
      prop(p, world, 'rock', x + direction * 6, y + 8)
      continue
    }
    if (purpose === 'harbor') {
      prop(p, world, 'fir', x - direction * 27, y - 1)
      prop(p, world, 'pine', x - direction * 34, y + 1)
      prop(p, world, kind, u, v, lot)
      prop(p, world, 'rock', x - direction * 24, y + 8)
      prop(p, world, 'shrub', x + direction * 16, y + 7)
    } else if (purpose === 'campus') {
      // A flower-lined reading garden with room to walk from the bridge.
      prop(p, world, 'blossom', x - direction * 28, y - 6)
      prop(p, world, kind, u, v, lot)
      prop(p, world, 'shrub', x - direction * 25, y + 5)
    } else {
      prop(p, world, 'fir', x - direction * 28, y - 2)
      prop(p, world, kind, u, v, lot)
      prop(p, world, 'pine', x - direction * 33, y + 2)
      prop(p, world, 'boulder', x - direction * (lot?.rise ? 30 : 20), y + 8)
      prop(p, world, 'shrub', x + direction * 18, y + 8)
    }
  }
  return p.canvas
}

export function currents(p: Pen, posts: Islet[], t: number) {
  for (const {
    at: [x, y],
    purpose,
    landing,
  } of posts) {
    if (purpose === 'grove') continue
    if (purpose === 'harbor' || purpose === 'campus') {
      // The campus pool is on the approach side. The harbor pier splits
      // its inlet in two, so keep the glints off the center planks.
      const offset = purpose === 'campus' ? 8 * Math.sign(landing[0] - x) : 0
      for (const dx of purpose === 'harbor' ? [-14, 10, 14] : [-7, 1, 5])
        box(
          p,
          x + offset + dx + Math.sin(t * Math.PI + dx) * 2,
          y + 12 + (dx === 1 || dx === 10 ? 1 : 0),
          3,
          1,
          '#e3fffb',
        )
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

export function airship(p: Pen, dock: Mooring, t: number, theme: Theme) {
  const a = (t * Math.PI) / 6
  const [x, y] = airshipPosition(dock, t)
  const [u, v, w, h] = frames.airship
  const { width, height } = dock
  p.drawImage(sheetFor('airship', theme), u, v, w, h, x - width / 2, y - height, width, height)
  if (theme !== 'meadow') {
    if (theme === 'neon') {
      const trail = 2 + Math.round(2 * Math.abs(Math.sin(a * 9)))
      box(p, x + width / 2 - 6, y - Math.round(height * 0.47), trail, 2, '#44ecfe')
      box(p, x + width / 2 - 6, y - Math.round(height * 0.47), 2, 1, '#edffff')
    } else {
      box(p, x - 2, y - 9, 3, 2, Math.sin(a * 7) > 0 ? '#ffcf59' : '#fff8a7')
    }
    return
  }
  const flicker = Math.round((Math.abs(Math.sin(a * 13)) * 4 * width) / w)
  const fx = x + Math.round(width / 3),
    fy = y - Math.round((height * 11) / h)
  box(p, fx, fy, 2, 1, '#ffdb67')
  box(p, fx, fy - flicker, 1, flicker * 2 + 1, '#ffe076')
}
