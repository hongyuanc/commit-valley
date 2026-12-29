import { dragonOrbit } from '../world/discovery'
import { mooring } from '../world/islets'
import type { Frontier } from '../world/biomes'
import type { World } from '../world/model'
import type { Theme } from '../world/themes'
import { grain, noise, random } from '../world/random'
import { box, line, oval, type Pen } from './pixels'

const stone = {
  dunes: ['#52283b', '#8e3640', '#b64a36', '#d35a32', '#e87b3a', '#ffa751', '#ffd87d'],
  frost: ['#283660', '#3a5894', '#427cb7', '#5dadd8', '#8aceef', '#b5efff', '#f5ffff'],
  glow: ['#221e43', '#433064', '#5c407d', '#795593', '#a26ca6', '#e7a1bc', '#ffd9ca'],
}
const soil = {
  dunes: ['#cd6436', '#e89145', '#f5ac50', '#ffc766', '#ffda83', '#fff0ae'],
  frost: ['#709ad0', '#a4c8e8', '#c6e4f6', '#e1f6ff', '#f4ffff', '#fffef0'],
  glow: ['#16474d', '#18605a', '#1b8070', '#38a87c', '#73c581', '#b1e486'],
}
const twilight = {
  dunes: ['#52264c', '#703154', '#923b5b', '#ad4c63', '#da7268', '#fa9870'],
  frost: ['#28234f', '#33417c', '#40599b', '#527fc6', '#71b3e3', '#8cdeef'],
  glow: ['#171637', '#23204a', '#2f2a69', '#404195', '#4a69ad', '#52b9c9'],
}
export function groundColors(biome: Frontier, theme: Theme) {
  return theme === 'neon' ? twilight[biome] : soil[biome]
}

// Broad wind ripples and snowdrifts follow the surface, including the
// smaller islands. Keep fine texture in patches instead of pixel noise.
export function terrainTone(biome: Frontier, x: number, y: number, seed: number, shade: number) {
  if (biome === 'glow') return Math.floor(shade * 6)
  const crest = (y + 10 * noise(x / 62, y / 40, seed + 14) + x * 0.08) % 14
  if (biome === 'dunes')
    return crest < 1.2 && shade > 0.4 ? 5 : Math.min(4, Math.floor(1 + crest * 0.105 + shade * 2.3))
  return crest < 2 && shade < 0.42 ? 1 : Math.min(5, Math.floor(0.4 + shade * 5.6))
}

export function escarpment(
  p: Pen,
  biome: Frontier,
  x: number,
  y: number,
  length: number,
  seed: number,
  light: number,
) {
  const ramp = stone[biome]
  const edge = grain(x, 9, seed)
  const column = noise(x / 5, 6, seed)
  const ledge = noise(x / 15, 7, seed) * 5
  const top = 2 + Math.floor(4 * column)
  const fringe = top + Math.round(edge ** 4 * 10)
  for (let j = 1; j <= length; j++) {
    const band = Math.floor(j + ledge)
    const d = j / length
    let index = Math.floor(2 + column * 2.8 + light - 2.3 * d)
    if (biome === 'dunes') {
      if (band % 12 <= 2) index += 1
      if (band % 12 === 4 || band % 12 === 10) index--
      if (j <= top) index = j === 1 ? 6 : 5
    } else if (biome === 'frost') {
      if (edge > 0.86) index++
      if (j <= fringe) index = j < top ? 6 : j < fringe - 1 ? 5 : 4
    } else {
      if (band % 7 === 1) index--
      if (j < fringe) {
        box(p, x, y + j, 1, 1, soil.glow[j < top - 1 ? 2 : j < fringe - 1 ? 1 : 0])
        continue
      }
      if (j === fringe + 2 && edge > 0.88) index = 6
    }
    box(p, x, y + j, 1, 1, ramp[j >= length - 1 ? 0 : Math.min(6, Math.max(1, index))])
  }
}

const caps = [
  ['#3a2241', '#832e51', '#c03445', '#ec5440', '#ff8664', '#fff5bb'],
  ['#302043', '#602975', '#9f43ae', '#d968cd', '#ffa2eb', '#fffbd8'],
  ['#202550', '#2d3988', '#4262bf', '#559bee', '#7be3ff', '#e6ffff'],
]
export function cap(p: Pen, x: number, y: number, r: number, h: number, variant: number, sun = -1) {
  const c = caps[variant % 3]
  const lip = Math.max(2, Math.round(r * 0.29))
  oval(p, x, y, r, lip, c[0])
  oval(p, x, y, r - 1, lip - 1, '#db867d')
  for (let i = 1 - r; i < r; i += 3)
    line(p, [x + i, y], [x + Math.round(i * 0.6), y + lip - 1], '#ffe29b')
  for (let j = 0; j <= h; j++) {
    const wide = Math.floor(r * Math.sqrt(1 - ((h - j) / (h + 0.3)) ** 2))
    for (let i = -wide; i <= wide; i++) {
      const u = (i * sun) / r
      const v = j / h
      const edge = Math.abs(i) === wide || j === 0
      const light = u > 0.18 && u < 0.8 && v < 0.5
      const shade = v - u * 0.45
      const tone = edge ? 0 : j === 1 || light ? 4 : shade < 0.67 ? 3 : shade < 1 ? 2 : 1
      box(p, x + i, y - h + j, 1, 1, c[tone])
    }
  }
  for (const [u, v, k] of [
    [-0.43, 0.44, 0.14],
    [0.12, 0.28, 0.12],
    [0.66, 0.6, 0.14],
    [-0.07, 0.77, 0.1],
    [-0.78, 0.76, 0.08],
  ]) {
    const a = Math.round(k * r)
    oval(p, x + u * r, y - (1 - v) * h, a, Math.floor(a * 0.72), c[5])
  }
}
function mushroom(p: Pen, x: number, y: number, r: number, h: number, variant: number) {
  const stem = Math.round(h * 0.61)
  for (let j = 0; j < stem; j++) {
    const w = Math.ceil(r * (0.16 + 0.19 * (1 - j / stem) ** 3))
    const u = x + Math.round(Math.sin((3 * j) / stem) * r * 0.12)
    box(p, u - w, y - j, 2 * w + 1, 1, '#412549')
    box(p, u - w + 1, y - j, 2 * w - 1, 1, j > stem * 0.7 ? '#924665' : '#d9887d')
    box(p, u - w + 1, y - j, w, 1, j > stem * 0.7 ? '#e19884' : '#ffe7ae')
  }
  cap(p, x, y - stem, r, h - stem, variant)
}

function mesa(p: Pen, x: number, y: number, r: number, h: number, seed: number) {
  const c = stone.dunes
  for (let i = -r; i <= r; i++) {
    const edge = Math.abs(i) / r
    const face = Math.floor(noise((x + i) / 4, 11, seed) * 2.5)
    const drop = Math.floor(edge * r * 0.29)
    const height =
      h -
      Math.floor(2 * noise((x + i) / 7, 13, seed)) -
      Math.floor(Math.max(0, edge - 0.55) * h * 2)
    for (let j = 0; j <= height; j++) {
      const band = (j + drop + Math.floor(noise(i / 8, j / 10, seed) * 2)) % 11
      const sun = i < -r * 0.17
      const tone =
        face +
        (sun ? 3 : 1) +
        (band < 2 ? 1 : band === 3 ? -1 : 0) +
        Number(grain(Math.floor(i / 3), Math.floor(j / 3), seed) > 0.82)
      const rim = height - j
      box(
        p,
        x + i,
        y - j,
        1,
        1,
        c[
          !rim || edge === 1
            ? 0
            : rim === 1
              ? 6
              : rim < 4
                ? 5
                : rim === 5
                  ? 1
                  : Math.min(6, Math.max(1, tone))
        ],
      )
    }
  }
}

function peak(p: Pen, x: number, y: number, r: number, h: number, seed: number) {
  for (let j = 0; j < h; j++) {
    const w = Math.floor((j / h) ** 0.82 * r + noise(j / 6, x, seed) * 3)
    const cut = Math.round(j * 0.16 + 4 * noise(j / 7, 4, seed))
    for (let i = -w; i <= w; i++) {
      const ridge = noise((i + j * 0.47) / 4, j / 10, seed)
      const snow = j < h * 0.22 + ridge * 15 - 2
      const tone = i < -cut ? (snow ? 6 : ridge > 0.5 ? 5 : 3) : snow ? 4 : ridge > 0.54 ? 2 : 1
      box(p, x + i, y - h + j, 1, 1, stone.frost[Math.abs(i) === w ? 1 : tone])
    }
  }
}

// Root the horizon just behind the far bank. The existing silhouette
// clips the bases, including the gap between the two young islands.
export function horizon(p: Pen, world: World) {
  const { land, region, biome } = world
  if (biome === 'vale') return
  const rng = random(region + 970)
  const dock = world.progress.earned.airship ? mooring(world) : null
  const orbit = world.progress.earned.dragon ? dragonOrbit(world, dock) : null
  const start = land.fire ? land.seat[0] - 89 : 96 + rng.int(0, 22)
  for (let x = start; x < 483; x += rng.int(90, 117)) {
    const y = land.north[x]
    if (
      !land.depth[x] ||
      y > 146 ||
      Math.abs(x - land.seat[0]) < 59 ||
      !land.depth[x - 38] ||
      !land.depth[x + 38]
    )
      continue
    const flyway = orbit && Math.abs(orbit.opening.center - x) < orbit.opening.radius + 54
    const h = Math.min(y - (flyway ? (orbit.scale === 2 ? 63 : 48) : 28), rng.int(40, 65))
    if (h < 22) continue
    // A steep bank can drop away under the outermost rock. Extend
    // the feet to meet it, never leaving a flat ledge hanging in air.
    const foot = Math.max(y + 18, ...land.north.slice(x - 45, x + 46))
    if (foot - y > 48 || land.south[x] < foot) continue
    if (biome === 'dunes') {
      const r = 14 + (x % 9)
      mesa(p, x - 18, foot, 17, h - 6, region)
      mesa(p, x + 6, foot, r, h + 15, region)
      mesa(p, x + 22, foot, 11, h - 14, region)
    } else if (biome === 'frost') {
      peak(p, x + 19, foot, 26, h, region)
      peak(p, x - 6, foot, 38, h + 16, region)
    } else {
      mushroom(p, x - 18, foot, 17, h + 5, 1)
      mushroom(p, x + 5, foot, 25, h + 18, world.theme === 'neon' ? 2 : 0)
      mushroom(p, x + 24, foot, 14, h - 4, 2)
    }
  }
}

export function plant(
  p: Pen,
  biome: Frontier,
  w: number,
  h: number,
  variant: number,
  theme: Theme,
) {
  const r = Math.floor((w - 1) / 2)
  if (biome === 'glow') {
    mushroom(p, 0, -1, r, h - 2, theme === 'neon' ? 2 : variant)
    if (r >= 8) mushroom(p, 1 - r, -1, 4, 9, (variant + 1) % 3)
  } else if (biome === 'frost') {
    const c = ['#202940', '#184557', '#2d757d', '#78aebe', '#c0e4f1', '#f8ffff']
    box(p, -2, -9, 5, 9, '#462c43')
    box(p, -1, -8, 2, 7, '#9e6148')
    for (let k = 0; k < 4; k++) {
      const wide = Math.max(2, Math.round(r * (1 - k * 0.2)))
      const y = -4 - Math.floor((k * (h - 6)) / 5)
      const tall = Math.min(h + y, Math.ceil(h * 0.31))
      for (let i = -wide; i <= wide; i++) {
        const j = Math.round(tall * (1 - Math.abs(i) / (wide + 1)))
        const v = y - j
        const fringe = Math.floor(grain(k, i, variant) * 3)
        box(p, i, v, 1, j + fringe + 1, c[0])
        box(p, i, v + 1, 1, j + fringe - 1, c[i < 0 ? 2 : 1])
        box(p, i, v + 1, 1, Math.floor(j * 0.55) + fringe, c[i < 0 ? 4 : 3])
        box(p, i, v + 1, 1, Math.ceil(j * 0.32), c[i <= 0 ? 5 : 4])
      }
    }
  } else {
    const c =
      theme === 'neon'
        ? ['#1a143d', '#14516b', '#2e9cbb', '#44f3ee', '#e5f5ff']
        : ['#30383b', '#166051', '#43a053', '#98d354', '#e9f173']
    if (r >= 7 && variant !== 0) {
      // Fan palm sized to the original planting slot.
      const y = -h + Math.floor(r * 0.62) + 2
      for (let j = 0; j > y; j--) {
        const x = Math.round(Math.sin(j / 8) * 2)
        box(p, x - 2, j - 1, 5, 1, '#592b3b')
        box(p, x - 1, j - 1, 3, 1, j % 4 === 0 ? '#853535' : '#cf6736')
        if (j % 4) box(p, x - 1, j - 1, 1, 1, '#ffbf5b')
      }
      for (const side of [-1, 1])
        for (const [len, lift] of [
          [r - 3, r * 0.73],
          [r, r * 0.36],
          [r - 3, -1],
        ]) {
          for (let i = 0; i <= len; i++) {
            const f = i / len
            const v = y - Math.round(Math.sin(f * 2.4) * lift - f ** 3 * 5)
            const thick = 2 + Math.round(Math.sin(f * 3.14) * 3) - Number(i % 3 === 1)
            box(p, side * i, v, 1, thick + 2, '#24333d')
            box(p, side * i, v + 1, 1, thick, c[side === 1 ? 1 : 2])
            box(p, side * i, v + 1, 1, 1, c[side === 1 ? 3 : 4])
          }
        }
      oval(p, -1, y + 3, 2, 2, '#692339')
      box(p, -2, y + 2, 2, 2, '#ff9531')
      return
    }
    const wide = r > 6 ? 3 : 2
    function arm(x: number, y: number, len: number, a: number) {
      box(p, x - a, y + 1, a * 2 + 1, len - 1, c[0])
      box(p, x - a + 1, y, a * 2 - 1, len - 1, c[0])
      box(p, x - a + 1, y + 2, a * 2 - 1, len - 3, c[1])
      box(p, x - a + 1, y + 1, a, len - 3, c[2])
      box(p, x - a + 1, y + 2, 1, len - 4, c[3])
      for (let j = 3; j < len - 3; j += 5) box(p, x - 1, y + j, 1, 1, c[4])
    }
    for (const s of [-1, 1]) {
      if (r < 6 && s === 1) continue
      const x = s * (r - 2),
        v = -Math.floor(h * (s === 1 ? 0.57 : 0.38))
      box(p, Math.min(0, x) - 1, v, Math.abs(x) + 3, 5, c[0])
      arm(x, v - 6, 10, 2)
      box(p, Math.min(0, x), v + 1, Math.abs(x) + 1, 2, c[2])
    }
    arm(0, -h + 3, h - 3, wide)
    box(p, -2, -h + 1, 4, 3, '#bd3050')
    box(p, -1, -h, 2, 3, '#ff9270')
  }
}

// A few flakes drift down to the bank, or luminous spores rise out of
// the moss. Integer cycles bring each trail back to its opening frame.
export function weather(p: Pen, { land, region, biome }: World, phase: number) {
  if (biome !== 'frost' && biome !== 'glow') return
  const snow = biome === 'frost'
  for (let i = 0; i < (snow ? 52 : 26); i++) {
    const x = 24 + Math.floor(grain(i, 51, region) * 512)
    if (!land.depth[x]) continue
    const t = (phase * (2 + (i % 3)) + grain(i, 52, region)) % 1
    const y = land.north[x] + grain(i, 53, region) * (land.south[x] - land.north[x])
    const u = x + Math.sin(t * Math.PI * 2 + i) * 6
    const v = y - (snow ? (1 - t) * 76 : t * 30)
    if (t < 0.09 || t > 0.92) continue
    if (!snow) {
      oval(p, u, v, 2, 2, '#ffe87940')
      box(p, u, v, 1, 2, '#ffff85')
    } else {
      box(p, u, v, 1, 1, '#ffffff')
      if (i % 4 === 1 && t > 0.22 && t < 0.7) box(p, u - 1, v, 3, 1, '#e6ffff')
    }
  }
}

// Fill only the existing peak and crag slots. The mountain grotto and
// floating spring have their own renderers, with animated water and gates.
export function outcrop(p: Pen, b: Frontier, w: number, h: number, seed: number, theme: Theme) {
  const r = Math.floor(w / 2) - 3
  const c = stone[b]
  const center = Math.floor(w * 0.13)
  if (b === 'dunes') {
    mesa(p, center, -8, Math.floor(r * 0.56), h - 9, seed)
    mesa(p, -center, -7, Math.floor(r * 0.55), Math.floor(h * 0.6), seed + 1)
  } else if (b === 'glow') {
    mushroom(p, center, -6, Math.floor(r * 0.7), h - 7, theme === 'neon' ? 2 : 1)
    mushroom(p, -center - 5, -4, Math.floor(r * 0.5), Math.floor(h * 0.69), 0)
  } else {
    peak(p, center, -6, Math.floor(r * 0.65), h - 7, seed)
    peak(p, -center, -5, Math.floor(r * 0.58), Math.floor(h * 0.63), seed)
  }
  // A scalloped collar of scree joins the vertical face to the bank.
  const rng = random(seed)
  for (let i = -r; i <= r; i++) {
    const base = -2 - Math.floor(5 * (i / r) ** 2)
    const up = 3 + Math.round((1 - Math.abs(i / r)) * (7 + noise(i / 5, 2, seed) * 6))
    const tone = Math.floor(noise(i / 4, 1, seed) * 3)
    box(p, i, base - up, 1, up + 1, c[0])
    box(p, i, base - up + 1, 1, up - 2, c[1 + tone])
    box(p, i, base - up + 1, 1, 3, c[4 + tone])
  }
  for (let i = 0; i < 15; i++) {
    const x = rng.int(-r + 3, r - 3)
    const y = -4 - Math.floor(4 * (x / r) ** 2) - rng.int(0, 3)
    const a = rng.int(2, 4)
    oval(p, x, y, a, 2, c[0])
    oval(p, x, y - 1, a - 1, 1, c[rng.int(2, 4)])
    box(p, x - 1, y - 2, 2, 1, c[6])
  }
  for (const side of [-1, 1]) {
    p.save()
    p.translate(side * (r - 7), -4)
    plant(p, b, 13, side === 1 ? 15 : 19, side === 1 ? 1 : 0, theme)
    p.restore()
  }
  if (b === 'glow') {
    mushroom(p, 7, -3, 7, 16, 2)
    mushroom(p, -15, -4, 4, 9, 1)
  }
}
