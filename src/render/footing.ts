import { colorsFor } from './colors'
import { dry } from '../world/land'
import { WIDTH, type World } from '../world/model'
import { grain, noise } from '../world/random'
import { box, type Pen } from './pixels'
import type { Plot } from './plots'

const alloy = ['#13112c', '#211d42', '#373564', '#514e88', '#6973a8', '#949acf', '#d4c1ff']

// Rubble, coping stones, stair treads and worn soil share a ramp.
export const ramps = {
  meadow: {
    stone: ['#443347', '#674855', '#866467', '#aa8570', '#d3ab81', '#ebcd9b', '#fff0bb'],
    beam: ['#4b2d39', '#653936', '#914a32', '#b76c38', '#d9904a', '#ffbd63', '#ffe09d'],
    earth: ['#718643', '#a39744', '#bf9b52', '#d6ad5b', '#eec677', '#f6d695'],
  },
  sakura: {
    stone: ['#412d46', '#58425b', '#775c6a', '#9b7c7d', '#c69a87', '#e1bd9e', '#ffebc1'],
    beam: ['#512638', '#6f2f37', '#9e3c2b', '#c35732', '#e77c3c', '#ffac60', '#ffe2ab'],
    earth: ['#72804c', '#a09356', '#c5986c', '#d9a76f', '#edbe85', '#f7d397'],
  },
  neon: {
    stone: alloy,
    beam: alloy,
    earth: ['#201e45', '#2f2d59', '#3c3c68', '#52507e', '#655f8d', '#8e8bba'],
  },
}

/** Replace grass tufts with compacted earth along the walls. Public
 * buildings have a wider apron, with a patch of paving before the steps. */
export function yard(p: Pen, world: World, lot: Plot, grid: Float32Array) {
  const { land, theme, region: seed } = world
  const { first, last, prop, base, door, level, rise, half } = lot
  const { stone, earth } = ramps[theme]
  const civic = base === 'stone' || base === 'square'
  const metal = theme === 'neon'
  const margin = lot.court ? 12 : civic ? 9 : 6
  const span = lot.court ? 12 : civic || base === 'soil' ? 10 : 8
  const threshold = level(door) + rise
  for (let u = first - margin; u <= last + margin; u++) {
    const step = level(u)
    const side = Math.max(first - u, u - last, 0)
    const back = side ? Math.ceil(side / 2) : 0
    const zone = Math.abs(door - u)
    const shoulder = grain(Math.floor(u / 3), prop.at[1], seed)
    for (let j = -back - 3; j <= rise + 8; j++) {
      const v = step + j
      if (!dry(land, u, v, 2)) continue
      const road = grid[v * WIDTH + u]
      const tile = zone + Math.abs(v - threshold) * 2
      const reach = Math.max(side * 1.35, 2 * (Math.abs(j) - rise) + side * 0.55)
      const jag = grain(u, v, seed) * 1.5 + shoulder * 2 + noise(u / 8, v / 3, seed) * 2
      const edge = span - reach - jag
      if (edge < 0) continue
      if (road < 0 && j >= rise + 2 && base !== 'square') continue
      const a = u + 2 * v,
        b = u - 2 * v + 620
      const paved = civic && (base === 'square' || tile < half + 10 || reach <= 3)
      let ink
      if (metal || paved) {
        const seam = a % 10 === 0 || b % 10 === 0
        const light = grain(Math.floor(a / 10), Math.floor(b / 10), seed) > 0.52
        ink = metal
          ? earth[seam || edge < 0.8 ? 0 : light ? 3 : 2]
          : stone[seam || edge < 0.9 ? 3 : light ? 5 : 4]
      } else {
        const tone = edge < 1.1 ? 1 : edge < 2.6 ? 2 : shoulder > 0.5 ? 3 : 4
        ink = earth[tone]
        if (base === 'roots') ink = edge < 2 ? '#62903d' : '#738337'
      }
      box(p, u, v, 1, 1, ink)
    }
  }
}

/** A course follows the measured wall. The outer face changes value at
 * each projecting corner. Stop at a real bank, even on the smallest plot. */
export function footing(p: Pen, world: World, lot: Plot) {
  const { region: seed, theme, mirrored } = world
  const { base, first, last, wall, rise, level, door, tilt, half, solid } = lot
  if (!rise) return
  const { stone, beam } = ramps[theme]
  const colors = base === 'timber' ? beam : stone
  const metal = theme === 'neon'
  const extension = lot.court ? Math.min(10, 2 + rise) : rise === 4 ? 2 : 1
  const { grass } = colorsFor(seed, theme)
  const sense = mirrored ? -1 : 1
  const propY = lot.prop.at[1]
  const width = lot.court ? Math.min(3, rise - 1) : 0
  for (let u = first - extension; u <= last + extension; u++) {
    const side = Math.max(0, first - u, u - last)
    let v = level(u) + width
    const from = wall[u - first] ?? level(u) - width
    const direction = level(u + 3 * sense) - level(u - 3 * sense)
    const sun = direction > 0 || (direction === 0 && (u - door) * sense <= 0) ? 1 : 0
    const block = Math.floor((u + (seed % 7)) / 7)
    const seam = (u + (seed % 7)) % 7 === 0
    const tint = grain(block, propY, seed) > 0.53 ? 1 : 0
    const end = side === extension
    while (v > from && !solid(u, v)) v--
    if (!solid(u, v)) continue
    let h = Math.max(0, rise - width - Math.floor(side / 2))
    while (h > 0 && !solid(u, v + h)) h--
    for (let y = from; y < v; y++) {
      if (!solid(u, y)) continue
      const paver = (u + y * 2) % 7 === 0 || (u - y * 2) % 7 === 0
      box(p, u, y, 1, 1, colors[lot.court ? (paver ? 3 : 4 + sun) : 1])
    }
    box(p, u, v, 1, 1, colors[end ? 2 : seam ? 3 : 4 + sun])
    for (let row = 1; row < h; row++) {
      const offset = (u + (seed % 7) + (row > 1 ? 3 : 0)) % 7
      const course = row === 2 ? 1 : 0
      const stoneFace = 2 + sun + tint - course
      const index = offset === 0 ? 1 : offset === 1 ? stoneFace + 1 : stoneFace
      box(p, u, v + row, 1, 1, colors[end ? 1 : Math.max(1, index)])
    }
    box(p, u, v + h, 1, 1, colors[metal ? 0 : 1])
    if (metal && h >= 3 && (u + first) % 13 < 4) box(p, u, v + 2, 1, 1, '#4ed6ea')
    // Sink the returns into the surrounding turf. A grassy lip breaks
    // the outline of the paving at each end of the hilltop terrace.
    if (lot.court && side > 1 && !metal) {
      const soil = Math.floor((side - 1) * 0.52 + grain(Math.floor(u / 4), propY, seed) * 2)
      const y = v + h - soil
      if (solid(u, y) && solid(u, y + soil)) {
        box(p, u, y, 1, soil + 1, grass[sun])
        box(p, u, y, 1, 1, grass[3 + sun])
        if (soil > 2 && u % 4 === 0) box(p, u, y + 1, 1, 2, '#567e3c')
      }
    }
  }
  const steps = rise / 2
  const stair = (theme === 'sakura' && base !== 'stone') || base === 'timber' ? beam : stone
  const top = level(door)
  for (let i = 0; i < steps; i++) {
    const cx = door - tilt * i,
      span = half + i
    for (let dx = -span; dx <= span; dx++) {
      const u = cx + dx
      const v = top + 2 * i + Math.floor((dx * tilt) / 2)
      const edge = Math.abs(dx) === span
      if (solid(u, v)) box(p, u, v, 1, 1, stair[edge ? 3 : 6])
      if (solid(u, v + 1)) box(p, u, v + 1, 1, 1, stair[edge ? 1 : 3])
      if (solid(u, v + 2)) box(p, u, v + 2, 1, 1, stair[1])
    }
  }
}

/** Grow back over the bottom course. These opaque pixels belong in the
 * same depth pass as the wall, including its cutout in the SVG motion layer. */
export function trim(p: Pen, { theme, region, mirrored }: World, lot: Plot) {
  const { prop, base, door, first, last, rise, half, level } = lot
  if (
    base === 'square' ||
    prop.kind === 'wagon' ||
    prop.kind === 'harbor' ||
    prop.kind === 'market'
  )
    return
  const seed = region + prop.at[0]
  const sakura = theme === 'sakura'
  for (const side of [-1, 1]) {
    const front = side === 1 ? last : first
    const roll = grain(front, prop.at[1], seed)
    const x = front - side * (2 + Math.round(roll * 3))
    const y = level(x) + rise
    if (Math.abs(x - door) < half + 4) continue
    if (![-3, -2, -1, 0, 1, 2, 3].every((dx) => lot.solid(x + dx, y) && lot.solid(x + dx, y - 5)))
      continue
    // Bolt the housing to the platform with a small, ribbed clamp.
    if (theme === 'neon') {
      if (base === 'roots' || base === 'soil') continue
      const { stone } = ramps.neon
      box(p, x - 2, y - 4, 5, 5, stone[0])
      box(p, x - 1, y - 4, 3, 4, stone[2])
      box(p, x - 1, y - 4, 3, 1, stone[5])
      box(p, x - 1, y - 3, 1, 3, stone[3])
      if (roll > 0.42) box(p, x - 1, y - 2, 2, 1, roll > 0.67 ? '#f59e55' : '#5fede8')
      continue
    }
    const sunny = mirrored ? side === 1 : side === -1
    // Small hand-placed clusters keep the exposed stone and threshold readable.
    const rim = sunny ? '#40663c' : '#324d48',
      leaf = sunny ? '#65973d' : '#4b833c'
    const light = sunny ? '#a9d63d' : '#8ebb41'
    const tall = roll > 0.37 && base !== 'soil'
    box(p, x - 3, y, 7, 1, rim)
    box(p, x - 2, y - 1, 5, 2, leaf)
    box(p, x - 2, y - 2, 1, 2, light)
    box(p, x + 1, y - 2, 2, 1, light)
    if (!tall) continue
    box(p, x - 2, y - 3, 6, 3, rim)
    box(p, x - 1, y - 5, 3, 2, rim)
    box(p, x - 1, y - 4, 4, 3, leaf)
    box(p, x - 3, y - 3, 3, 2, leaf)
    box(p, x - 2, y - 4, 2, 2, light)
    box(p, x + 1, y - 3, 2, 1, light)
    box(p, x - 1, y - 1, 1, 1, light)
    if (roll > 0.68 || sakura) {
      box(p, x, y - 5, 2, 2, sakura ? '#e9608a' : '#f88338')
      box(p, x, y - 5, 1, 1, sakura ? '#ffe1da' : '#ffef82')
      box(p, x + 2, y - 2, 1, 1, sakura ? '#ffd2d3' : '#ffef82')
    }
  }
}
