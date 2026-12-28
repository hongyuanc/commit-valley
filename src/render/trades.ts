import { frames } from '../art/atlas'
import { milestones, type Frontier } from '../world/biomes'
import type { World, Prop } from '../world/model'
import type { Theme } from '../world/themes'
import { box, oval, surface, type Pen } from './pixels'
import { cap, plant, outcrop } from './wilds'
import type { Plot } from './plots'

const linen = ['#442339', '#8e4140', '#b96744', '#d98e54', '#ffc575', '#ffe7a4', '#fff9d7']
const cedar = ['#30203a', '#5b2a37', '#803933', '#b45231', '#d87a38', '#ffad5a', '#ffdd93']
const pearl = ['#402144', '#782e56', '#ad5d65', '#d58b76', '#f9bb84', '#ffe5a3', '#fffac8']
const neon = ['#14132d', '#29214c', '#373273', '#535196', '#7584bc', '#8ed7f9', '#f6feff']
const ice = ['#253253', '#29567a', '#588fba', '#89c2db', '#cbecfb', '#fffefa']
const turquoise = ['#222438', '#15405a', '#147184', '#14a5a1', '#58e0ca', '#c1fff3']
const rose = ['#431f39', '#811b49', '#bd2850', '#ec4650', '#ff8871', '#ffdd83']
const gold = ['#56233a', '#a64326', '#de691b', '#ffa123', '#ffda44', '#fff9c4']
const iris = ['#201539', '#4b2266', '#833f9a', '#b457ce', '#fa9fea', '#fff4fb']

function glaze(theme: Theme) {
  return theme === 'neon' ? iris : theme === 'sakura' ? rose : turquoise
}

// Vary the radius of each course to describe the shoulder of the dome.
// Ribs converge at the cap and the gold belt wraps the drum below it.
function cupola(p: Pen, x: number, y: number, r: number, h: number, c: string[], sun: number) {
  const belt = Math.max(2, Math.round(r * 0.24))
  oval(p, x, y, r - 1, belt, c[0])
  oval(p, x, y - 1, r - 1, belt - 1, gold[4])
  for (let j = 0; j < h; j++) {
    const v = j / h
    const w = Math.round(
      r * (v < 0.68 ? Math.sin(v * 2.28) ** 1.4 : Math.sqrt(1 - ((v - 0.68) * 2.2) ** 2)),
    )
    for (let i = -w; i <= w; i++) {
      const u = (i * sun) / Math.max(1, w)
      const ridge = Math.abs(u - 0.39) < 0.065 || Math.abs(u + 0.44) < 0.055
      const tone =
        Math.abs(i) === w
          ? 0
          : ridge
            ? 2
            : u < -0.53
              ? 1
              : u < -0.08
                ? 2
                : u < 0.4
                  ? 3
                  : u < 0.8
                    ? 4
                    : 3
      box(p, x + i, y - h + j, 1, 1, v < 0.31 ? gold[4] : c[tone])
      if (j === h - 3 && Math.abs(i) < w)
        box(p, x + i, y - h + j, 1, 1, Math.abs(i) % 4 === 0 ? gold[4] : c[2])
    }
  }
  box(p, x - 1, y - h, 3, 3, c[0])
  box(p, x, y - h, 1, 3, gold[4])
  box(p, x + sun * Math.round(r * 0.5), y - h * 0.5, Math.ceil(r * 0.2), 2, c[5])
}

export function crown(p: Pen, world: World, x: number, top: number, r: number, h: number) {
  const { theme, biome, mirrored } = world
  const sun = mirrored ? 1 : -1
  if (biome === 'vale' || world.personal?.focal) return false
  if (biome === 'glow') {
    cap(p, x, top + h - 2, r + 2, h - 2, theme === 'neon' ? 2 : theme === 'sakura' ? 1 : 0, sun)
    for (let i = 4 - r; i < r; i += 6) {
      const y = top + h + Math.floor((r - Math.abs(i)) * 0.13)
      box(p, x + i, y, 1, 4, pearl[0])
      box(p, x + i - 1, y + 3, 3, 3, gold[3])
      box(p, x + i, y + 3, 1, 2, pearl[6])
    }
  } else if (biome === 'dunes') {
    cupola(p, x, top + h - 1, r, h - 1, glaze(theme), sun)
  } else {
    // Steep, tiered snowy shingles. The edge of each course casts a
    // separate staggered shadow on the timber below.
    for (let k = 0; k < 2; k++) {
      const radius = r - k * 4
      for (let i = -radius; i <= radius; i++) {
        const a = Math.abs(i)
        const end = top + h - k * 6 - Math.floor(a / 2)
        const start = top + Math.floor(((h - 6 * k - radius / 2 - 2) * a) / radius)
        const lit = i * sun > 0
        box(p, x + i, start, 1, end - start + 3, ice[0])
        box(p, x + i, start + 1, 1, end - start, ice[lit ? 4 : 2])
        box(p, x + i, start + 1, 1, Math.ceil((end - start) * 0.6), ice[lit ? 5 : 3])
        if (a % 4 === 1 && end - start > 4) box(p, x + i, end - 2, 1, 2, ice[lit ? 3 : 1])
        if (a === 1) box(p, x + i, start + 1, 1, end - start - 1, ice[4])
        box(p, x + i, end, 1, 1, cedar[lit ? 5 : 3])
        if (i % 5 === 0) box(p, x + i, end + 1, 1, 3, ice[4])
      }
    }
  }
  return true
}

function stall(p: Pen, b: Frontier, theme: Theme, fair: boolean) {
  const c = theme === 'neon' ? iris : b === 'frost' ? ice : b === 'glow' ? rose : glaze(theme)
  const trim = fair ? gold : linen
  for (let i = -9; i <= 9; i++) {
    const y = -1 - Math.floor(Math.abs(i) / 2)
    box(p, i, y - 11, 1, 12, cedar[0])
    box(p, i, y - 10, 1, 9, cedar[i < 0 ? 2 : 1])
    box(p, i, y - 4, 1, 4, cedar[i % 4 === 0 ? 1 : i < 0 ? 4 : 3])
    box(p, i, y - 4, 1, 1, trim[5])
    if (i % 3 === 0) box(p, i, y - 6, 2, 2, b === 'frost' ? ice[4] : i % 2 ? rose[3] : gold[3])
  }
  if (b === 'glow') cap(p, 0, -11, 10, 9, fair ? 2 : 1)
  else
    for (let i = -10; i <= 10; i++) {
      const v = -10 - Math.floor(Math.abs(i) / 2)
      const cloth = Math.floor((i + 10) / 3) % 2 ? trim : c
      const a = -20 + Math.floor(Math.max(0, Math.abs(i) - 5) * 0.7)
      box(p, i, a, 1, v - a + 2, c[0])
      box(p, i, a + 1, 1, v - a - 1, cloth[i < 0 ? 4 : 3])
      box(p, i, v - 2, 1, 2 + (i % 3 === 0 ? 1 : 0), cloth[2])
      box(p, i, v - 3, 1, 1, cloth[5])
    }
  if (fair)
    for (const x of [-8, 0, 8]) {
      const y = x ? -14 : -11
      box(p, x, y - 6, 1, 9, gold[0])
      oval(p, x, y + 2, 2, 2, gold[0])
      oval(p, x, y + 2, 1, 1, gold[4])
      box(p, x, y + 1, 1, 2, '#fffbe2')
      box(p, x - 2, y - 6, 5, 2, gold[3])
      box(p, x, y - 8, 1, 4, gold[5])
    }
}

function chalet(p: Pen, r: number, y: number, top: number, sun: number) {
  const a = Math.ceil(r * 0.56),
    b = r - a
  const ridge = top + b
  const pitch = y - ridge - Math.ceil(a / 2)
  for (let i = -a; i <= a; i++) {
    const u = i - b
    const edge = ridge + Math.round((Math.abs(i) * pitch) / a) + Math.floor(i / 2)
    const v = Math.max(edge + 2, y - Math.floor(Math.abs(u) / 2) + 1)
    box(p, u, edge, 1, v - edge + 2, cedar[0])
    box(p, u, edge + 1, 1, v - edge, cedar[i % 4 === 0 ? 2 : sun < 0 ? 4 : 3])
    box(p, u, edge, 1, 4, ice[0])
    box(p, u, edge + 1, 1, 2, ice[5])
  }
  for (let j = 0; j <= a; j++) {
    const y0 = ridge + Math.round((j * pitch) / a) + Math.floor(j / 2)
    for (let i = 0; i <= 2 * b; i++) {
      const v = y0 - Math.floor(i / 2)
      const drift = (i * 17 + j * 7) % 11
      const tone =
        i === 2 * b || j === a
          ? 0
          : i === 0 || j === 0
            ? 5
            : j === a - 1
              ? 2
              : j + (i % 3) >= a - 2
                ? 3
                : drift < 2
                  ? 4
                  : sun === 1 || j < a * 0.55
                    ? 5
                    : 4
      const course = j === a ? 3 : Math.ceil(pitch / a) + 2
      box(p, -b + j + i, v, 1, course, ice[tone])
      if (j === a && i % 4 === 2) box(p, -b + j + i, v + 2, 1, 2 + (i % 3), ice[4])
    }
  }
  const stack = Math.floor(r * 0.45)
  box(p, stack - 2, top, 5, 8, ice[0])
  box(p, stack - 1, top + 1, 3, 6, cedar[3])
  box(p, stack - 1, top + 2, 1, 4, cedar[5])
  box(p, stack - 3, top, 7, 3, ice[0])
  box(p, stack - 2, top, 5, 2, ice[5])
  oval(p, -b, ridge + 6, 2, 2, cedar[0])
  oval(p, -b, ridge + 6, 1, 1, gold[4])
}

function dwelling(
  p: Pen,
  b: Frontier,
  world: World,
  lot: Plot,
  w: number,
  h: number,
  level: number,
) {
  const { theme, mirrored } = world
  const { prop, door } = lot
  const [x, y] = prop.at
  const sun = mirrored ? 1 : -1
  const wall = theme === 'neon' ? neon : b === 'glow' ? pearl : b === 'dunes' ? linen : cedar
  const light = theme === 'neon' ? '#7affff' : '#ffcf45'
  const r = Math.floor((w - 1) / 2)
  const wide = prop.kind === 'hall'
  const height = wide ? 24 : level >= 1 ? 15 : 12
  const foot = (i: number) => lot.level(x + i) - y - 1
  const dx = door - x
  const left = lot.first - x,
    right = lot.last - x
  // The sill follows the original masonry survey, even if a themed door
  // is offset. The cornice above it always has two 2:1 faces.
  for (let i = left; i <= right; i++) {
    const base = foot(i)
    const eave = -height - Math.floor(Math.abs(i) / 2)
    const lit = i * sun > 0
    const post = i === left || i === right || i === 0
    box(p, i, eave, 1, base - eave + 1, wall[0])
    if (base > eave + 2) {
      box(p, i, eave + 1, 1, base - eave - 1, wall[post ? 1 : lit ? 5 : 3])
      if (!post && b === 'frost')
        for (let j = eave + 3; j < base; j += 3) box(p, i, j, 1, 1, wall[lit ? 4 : 2])
      if (wide) {
        box(p, i, eave + 11, 1, 3, wall[1])
        box(p, i, eave + 12, 1, 1, wall[5])
        if (Math.abs(i) % 6 <= 2 && Math.abs(i) > 2) {
          box(p, i, eave + 4, 1, 6, wall[0])
          if (Math.abs(i) % 6 === 1) box(p, i, eave + 5, 1, 4, light)
        }
      }
      if (!post && i % 6 === 1) box(p, i, base - 2, 2, 1, wall[lit ? 4 : 2])
      box(p, i, base - 1, 1, 1, wall[lit ? 3 : 2])
      box(p, i, eave + 1, 1, 2, wall[lit ? 3 : 1])
    }
  }
  if (b === 'frost') chalet(p, r, -height, -h + 1, sun)
  if (b === 'glow') {
    const v = -height - 2
    cap(
      p,
      0,
      v,
      r,
      h + v - 1,
      theme === 'neon' ? 2 : wide || theme === 'sakura' ? 1 : level ? 0 : 2,
      sun,
    )
    if (level || wide) {
      oval(p, -3, v - 4, 4, 4, wall[0])
      oval(p, -3, v - 4, 3, 3, wall[5])
      oval(p, -3, v - 4, 2, 2, wall[1])
      box(p, -4, v - 5, 3, 3, light)
      box(p, -3, v - 6, 1, 5, wall[1])
    }
  }
  if (b === 'dunes') {
    const v = -height - 1
    for (let i = 1 - r; i < r; i++) {
      const rise = Math.floor(Math.abs(i) / 2)
      const a = v - r + rise
      const end = v - rise
      box(p, i, a, 1, end - a + 2, wall[0])
      box(p, i, a + 1, 1, end - a, wall[3])
      box(p, i, end - 2, 1, 3, wall[i * sun > 0 ? 5 : 4])
      if (Math.abs(i) % 4 < 2) {
        box(p, i, end - 4, 1, 3, wall[1])
        box(p, i, end - 4, 1, 2, wall[i * sun > 0 ? 6 : 4])
      }
      box(p, i, end - 2, 1, 1, wall[6])
    }
    const base = v - Math.floor(r * 0.41)
    if (level || wide) {
      const color = prop.kind === 'cottage' ? rose : glaze(theme)
      cupola(p, 0, base, Math.floor(r * 0.68), h + base - 1, color, sun)
    } else {
      for (let i = -6; i <= 6; i++) {
        const a = base - Math.floor(Math.abs(i) / 2)
        box(p, i, a - 6, 1, 8, wall[0])
        box(p, i, a - 5, 1, 6, wall[i * sun > 0 ? 5 : 3])
        box(p, i, a - 6, 1, 1, wall[6])
        if (i % 3 === 1 || i % 3 === -2) box(p, i, a - 4, 1, 3, wall[0])
      }
      for (let i = -6; i <= 6; i++) {
        const edge = base - 13 + Math.floor(Math.abs(i) / 2)
        box(p, i, edge, 1, base - 6 - Math.floor(Math.abs(i) / 2) - edge, wall[0])
        box(p, i, edge + 1, 1, Math.max(0, base - 7 - Math.floor(Math.abs(i) / 2) - edge), wall[5])
      }
    }
  }
  if (level === 2) {
    const a = dx < 0 ? 6 : -6
    const base = -h + 15
    box(p, a - 4, base - 8, 9, 11, wall[0])
    box(p, a - 3, base - 7, 7, 9, wall[4])
    box(p, a + 1, base - 7, 3, 9, wall[2])
    box(p, a - 2, base - 6, 2, 5, wall[0])
    box(p, a - 2, base - 5, 1, 3, light)
    if (b === 'dunes') cupola(p, a, base - 8, 6, 7, gold, sun)
    if (b === 'glow') cap(p, a, base - 8, 7, 7, 1, sun)
    if (b === 'frost')
      for (let i = -6; i <= 6; i++) {
        const v = base - 14 + Math.abs(i)
        box(p, a + i, v, 1, 9 - Math.abs(i), ice[0])
        box(p, a + i, v + 1, 1, 7 - Math.abs(i), ice[i * sun > 0 ? 5 : 3])
      }
  }
  for (let i = left + 3; i < right - 1; i += 6) {
    const v = foot(i) - 7
    if (Math.abs(i - dx) < 6 || v < -height - Math.floor(Math.abs(i) / 2) + 2) continue
    box(p, i - 2, v, 5, 6, wall[1])
    box(p, i - 1, v - 1, 3, 6, wall[0])
    box(p, i - 1, v, 3, 4, light)
    box(p, i, v, 1, 4, wall[2])
    box(p, i - 1, v + 1, 3, 1, wall[2])
    box(p, i - 2, v + 5, 5, 1, wall[5])
  }
  for (let i = -3; i <= 3; i++) {
    const a = foot(dx + i)
    const start = foot(dx) - 9 + Math.floor((i * i) / 4)
    box(p, dx + i, start, 1, a - start + 1, wall[0])
    if (Math.abs(i) < 3) {
      box(p, dx + i, start + 1, 1, a - start - 1, i === 0 ? cedar[1] : cedar[3])
      box(p, dx + i, start + 1, 1, 2, light)
    }
    if (level === 1 && prop.kind === 'cottage') {
      box(p, dx + i, start - 1, 1, 4, wall[0])
      box(p, dx + i, start, 1, 2, i % 2 ? glaze(theme)[4] : linen[6])
    }
  }
  box(p, dx + 1, foot(dx) - 3, 1, 1, gold[5])
  if (level === 1 && prop.kind === 'cottage') {
    const u = dx > 0 ? -7 : 7
    box(p, u - 3, -12, 7, 1, wall[0])
    box(p, u, -11, 1, 3, wall[0])
    oval(p, u, -7, 3, 3, wall[0])
    oval(p, u, -7, 2, 2, b === 'frost' ? ice[4] : b === 'dunes' ? turquoise[3] : gold[3])
    box(p, u - 1, -8, 1, 2, light)
  }
}

const trees = ['spruce', 'oak', 'fir', 'pine', 'ancient', 'poplar', 'blossom', 'sapling']
const houses = [
  'cottage',
  'cabin',
  'gables',
  'homestead',
  'thatch',
  'hall',
  'inn',
  'bakery',
  'barn',
]
// Assemble once per scene. The very same canvas cuts the silhouette out
// of the moving SVG layer and paints the stills, GIFs and interactive map.
export function regionalSprite(world: World, prop: Prop, lot?: Plot) {
  const { biome, theme } = world
  if (biome === 'vale') return
  const {
    kind,
    at: [x, y],
  } = prop
  const growth = world.progress.scores.growth
  const nativeTree = biome === 'glow' && (x + y) % 3 === 0
  const tree = !nativeTree && !prop.chapter && !prop.reward && trees.includes(kind)
  const market = kind === 'market' && growth >= milestones.market
  const rocks = kind === 'peak' || kind === 'crag'
  if (!tree && !rocks && !market && (!lot || !houses.includes(kind))) return
  const [, , w, h] = frames[kind]
  const p = surface(w, h)
  p.translate(Math.floor(w / 2), h)
  if (rocks) outcrop(p, biome, w, h, world.region + x, theme)
  else if (tree)
    plant(p, biome, w, biome === 'dunes' && w < 16 ? Math.min(h, 17) : h, (x + 2 * y) % 3, theme)
  else if (market) stall(p, biome, theme, growth >= milestones.fair)
  else if (lot) {
    const level =
      kind === 'cabin'
        ? Number(growth >= milestones.cabin) + Number(growth >= milestones.tower)
        : kind === 'cottage'
          ? Number(growth >= milestones.cottage)
          : Number(kind === 'hall' || kind === 'inn' || kind === 'gables')
    dwelling(p, biome, world, lot, w, h, level)
  }
  return p.canvas
}

// Three strings of festival lights are anchored at the upgraded stall.
// Give each trade its own procession above the awning.
export function fairLights(p: Pen, world: World, x: number, y: number, t: number) {
  if (world.progress.scores.growth < milestones.fair) return
  for (const i of [-1, 0, 1]) {
    const f = (t / 4 + (i + 1) / 3) % 1
    const u = x + 8 * i + Math.round(3 * Math.sin(2 * Math.PI * f))
    const v = y - 18 - Math.round(f * 20)
    if (f < 0.1 || f > 0.9) continue
    if (world.biome === 'glow') {
      oval(p, u, v, 4, 4, '#fff84936')
      box(p, u - 1, v - 1, 3, 3, '#ffb92b')
      box(p, u, v - 1, 1, 2, '#fffdbd')
    } else if (world.biome === 'frost') {
      box(p, u - 2, v, 5, 1, '#a9e3ff')
      box(p, u, v - 2, 1, 5, '#ecffff')
      box(p, u - 1, v - 1, 3, 3, '#ffffff')
    } else {
      oval(p, u, v, 2, 3, gold[0])
      oval(p, u, v, 1, 2, gold[3])
      box(p, u, v - 1, 1, 3, gold[5])
      box(p, u, v + 3, 1, 2, rose[2])
    }
  }
}
