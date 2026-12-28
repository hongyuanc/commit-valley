import { frames } from '../art/atlas'
import type { Point, World } from '../world/model'
import type { Theme } from '../world/themes'
import { grain, noise, random } from '../world/random'
import { box, line, oval, surface, type Pen } from './pixels'

const grass = {
  mountain: ['#567784', '#668f8f', '#7aa69a', '#98baa0', '#b5d2b4', '#d4e1c3'],
  islands: ['#288a75', '#36aa71', '#55c36a', '#86d65d', '#b5e362', '#d8e875'],
  forest: ['#256355', '#328257', '#4e9e58', '#73b856', '#9cca54', '#bdda62'],
  town: ['#90964a', '#afb148', '#bec054', '#d2cd62', '#e5db7d', '#f2e59b'],
}
export function regionalGrass({ land, theme }: World, original: string[]) {
  if ((land.young && land.young < 3) || theme === 'neon') return original
  if (land.kind === 'lake' || land.kind === 'river') return original
  return grass[land.kind]
}

/** Drifts break into little fingers of thaw just below the tree line. */
export function snow(x: number, y: number, seed: number, shade: number) {
  const height = y + noise(x / 26, y / 13, seed + 1) * 47 + shade * 32
  if (height > 170) return
  if (height > 165) return '#8fb0be'
  return ['#9eb9d6', '#b6d7ee', '#d6edf7', '#f3fcff', '#fffef0'][Math.min(4, Math.floor(shade * 5))]
}

// Wind bends the trunk and drooping leaflets fan out in two tiers.
export function palm(theme: Theme) {
  const p = surface(37, 38)
  const frond =
    theme === 'neon'
      ? ['#191237', '#185688', '#229eab', '#22e8d4', '#d4faff']
      : theme === 'sakura'
        ? ['#48304c', '#9d3562', '#dc5587', '#ff9fa9', '#fff2d5']
        : ['#173d47', '#146452', '#269454', '#7fcc37', '#d4f360']
  for (let i = 0; i < 26; i++) {
    const x = 14 + Math.round(6 * Math.sin(i / 17))
    box(p, x - 2, 37 - i, 5, 1, '#502835')
    box(p, x - 1, 37 - i, 3, 1, i % 4 === 0 ? '#95442c' : '#cb7432')
    if (i % 4 !== 0) box(p, x - 1, 37 - i, 1, 1, '#ffce73')
  }
  for (const d of [-1, 1]) {
    for (const [len, h, fall] of [
      [11, 10, 10],
      [16, 5, 13],
      [9, 3, 15],
    ]) {
      for (let j = 0; j <= len; j++) {
        const f = j / len
        const x = 19 + d * j
        const y = Math.round(12 - h * Math.sin(f * 2.25) + fall * f ** 3 + (d > 0 ? f * 2 : 0))
        const w = Math.max(0, Math.round(Math.sin(f * 3.1) * 4) - (j % 3 === 0 ? 2 : 0))
        box(p, x, y - 1, 1, w + 4, frond[0])
        box(p, x, y, 1, w + 2, frond[d > 0 ? 1 : 2])
        box(p, x, y, 1, w > 1 ? 2 : 1, frond[d > 0 ? 3 : 4])
      }
    }
  }
  for (const [x, y] of [
    [16, 15],
    [20, 16],
    [22, 14],
  ]) {
    oval(p, x, y, 2, 2, '#562737')
    box(p, x - 1, y - 1, 2, 2, '#eb8130')
  }
  return p.canvas
}

export function islandFalls({ land, region, fields, sites, neighbors }: World): Point[] {
  if (land.kind !== 'islands' || land.fire) return []
  const falls: Point[] = []
  const lots = [...sites, ...fields, ...neighbors]
  for (const [a, b] of land.young
    ? [
        [109, 156],
        [275, 362],
      ]
    : [
        [44, 91],
        [242, 310],
        [452, 497],
      ]) {
    let best = -Infinity,
      chosen = 0
    for (let x = a; x <= b; x++) {
      const y = land.south[x]
      if (!y || land.depth[x] < 23) continue
      const gap = Math.min(...lots.map(({ at: [u, v] }) => Math.hypot(x - u, (y - v) * 1.7)))
      const score = Math.min(48, gap) + land.depth[x] / 4 + grain(x, 0, region) * 4
      if (score > best) {
        chosen = x
        best = score
      }
    }
    if (chosen) falls.push([chosen, land.south[chosen]])
  }
  return falls
}
export function spring(p: Pen, world: World, [x, y]: Point) {
  const neon = world.theme === 'neon'
  const rng = random(world.region + x)
  const cols = neon
    ? ['#4b32a0', '#006dd4', '#12e9ff', '#bbfff9']
    : ['#0b8ca6', '#08c0d7', '#43efea', '#dbfff7']
  for (let i = 0; i < 4; i++)
    oval(p, x, y - 3, 15 - i * 2, 7 - i, [cols[0], cols[3], cols[2], cols[1]][i])
  for (let u = -9; u <= 9; u++) {
    const len = fallLength(world, x, u)
    const shade = Math.abs(u) === 9 ? 3 : Math.floor(noise(u / 2, 5, x) * 3)
    box(p, x + u, y - 2, 1, len + 2, cols[shade])
    box(p, x + u, y - 3, 1, 3 + rng.int(0, 4), cols[3])
    box(p, x + u, y + len - 6, 1, 7, cols[2])
    box(p, x + u, y + len - 3, 1, 4, cols[3])
  }
  for (const d of [-1, 1]) {
    oval(p, x + d * 13, y - 2, 4, 2, '#164f59')
    oval(p, x + d * 13, y - 3, 3, 2, neon ? '#40e3ff' : '#71bc47')
  }
}
function fallLength({ land }: World, x: number, u: number) {
  return Math.min(
    295 - land.south[x],
    land.depth[x] + 21 - Math.abs(u) * 2 + Math.round(noise(u / 2, 7, x) * 8),
  )
}
export function cascade(p: Pen, world: World, [x, y]: Point, t: number) {
  for (let i = 0; i < 22; i++) {
    const dx = (i % 17) - 8,
      len = fallLength(world, x, dx)
    const u = (t * (1 + (i % 3) * 0.25) + i * 0.349) % 1
    box(p, x + dx, y + u * (len - 6), 1, 2 + (i % 5), i % 3 ? '#dafffe' : '#66fcff')
    if (i % 2) box(p, x + dx, y + len + u * 7, 2, 2, '#eaffff')
  }
}

// Native overlapping crowns and high branches silhouetted behind the village.
export function highGrove(p: Pen, world: World, sheet: HTMLCanvasElement) {
  const { land, theme } = world
  if (land.kind !== 'forest' || land.fire) return
  const rng = random(world.region + 137)
  const [sx, sy, w, h] = frames[theme === 'sakura' ? 'blossom' : 'ancient']
  const bark =
    theme === 'neon' ? ['#161333', '#5c2e88', '#e355c5'] : ['#382839', '#783c2c', '#b76535']
  for (let x = land.young ? 126 : 78; x < 490; x += rng.int(67, 94)) {
    const y = land.north[x] + 11
    if (y > 125 || Math.abs(x - land.seat[0]) < 58 || land.south[x] - y < 7) continue
    const height = Math.min(y - 24, rng.int(39, 65))
    oval(p, x, y, 21, 4, '#0d433761')
    for (let j = 0; j < height; j++) {
      const u = x + Math.round(Math.sin(j * 0.11) * 2)
      const r = 5 + Math.max(0, 8 - j)
      box(p, u - r, y - j, r * 2, 1, bark[0])
      box(p, u - r + 2, y - j, r + 2, 1, bark[1])
      if (j % 13 < 11) box(p, u - r + 3, y - j, 2, 1, bark[2])
    }
    for (const d of [-1, 1]) {
      for (let i = -3; i <= 3; i++)
        line(
          p,
          [x + i, y - 11],
          [x + d * 22 + i, y - height + 6],
          bark[Math.abs(i) === 3 ? 0 : i < 0 ? 2 : 1],
        )
    }
    for (const [a, b] of [
      [-20, 8],
      [18, 6],
      [1, 10],
      [-8, -2],
      [12, -6],
      [-14, -9],
      [0, -15],
    ]) {
      const u = x + a + rng.int(-4, 4),
        v = y - height + b + rng.int(0, 5)
      p.drawImage(sheet, sx, sy, w, h - 5, u - Math.floor(w / 2), v - 8, w, h - 5)
      for (let i = 0; i < 2; i++) {
        const m = u + rng.int(-11, 11),
          n = v + rng.int(5, 11)
        const len = rng.int(7, 18)
        box(p, m, n, 1, len, theme === 'neon' ? '#2af4fd' : '#255247')
        box(p, m - 1, n + len, 3, 3, bark[0])
        box(p, m, n + len, 1, 2, theme === 'neon' ? '#ff70cc' : '#ffdc54')
      }
    }
  }
}
