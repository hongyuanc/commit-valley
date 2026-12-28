import type { World } from '../world/model'
import { shelf, skySpring } from '../world/islets'
import { grain } from '../world/random'
import { prop, slab } from './islets'
import { box, oval, type Pen } from './pixels'

const clouds = {
  neon: ['#392a76', '#7058ca', '#58a3f8', '#96ffff', '#e5feff'],
  sakura: ['#af7aa8', '#da97be', '#ffbfd5', '#ffe2e5', '#fffcef'],
  meadow: ['#698cc2', '#91c6e8', '#bce9fa', '#e4faff', '#fffef0'],
}

// A wispy cloud curls around the rock on both sides of the spillway.
function mistBank(p: Pen, color: string[], x: number, y: number, side: number) {
  for (const [dx, dy, r] of [
    [31, 0, 5],
    [26, -2, 8],
    [20, 0, 7],
    [16, 1, 4],
    [24, 3, 5],
  ]) {
    const u = x + side * dx,
      v = y + dy
    const h = Math.ceil(r * 0.72)
    oval(p, u, v, r + 1, h + 1, color[0])
    oval(p, u, v, r, h, color[1])
    oval(p, u, v - 1, r, h - 1, color[2])
    oval(p, u, v - 2, r - 1, h - 2, color[3])
    oval(p, u - 1, v - h + 1, r - 3, 1, color[4])
  }
  for (const [dx, dy, w] of [
    [27, 1, 13],
    [18, 4, 15],
    [16, 5, 7],
  ]) {
    box(p, x + side * dx - (side < 0 ? w : 0), y + dy, w, 1, color[3])
  }
}

export function cloudSpring(p: Pen, world: World, x: number, y: number) {
  const { land, theme, region } = world
  const spring = skySpring(land, region)
  if (!spring) return
  const { isle, lip, mist } = spring
  const top = isle.at[1]
  const neon = theme === 'neon'
  const color = clouds[theme]
  p.translate(-x, -y)
  slab(p, isle, region, theme, world.biome)
  for (const side of [-1, 1]) mistBank(p, color, x, top + 7 + side, side)

  // A shallow blue pool narrows into a channel at the near edge.
  oval(p, x + 2, top, 14, 6, neon ? '#6b5ccc' : '#73a641')
  oval(p, x + 2, top, 13, 5, neon ? '#65b9ff' : '#ffe9a3')
  oval(p, x + 2, top, 12, 4, '#4be5ef')
  oval(p, x + 3, top - 1, 9, 3, neon ? '#4d3cdf' : '#1a97c4')
  prop(p, world, theme === 'sakura' ? 'blossom' : 'oak', x - 16, top + 1)
  prop(p, world, 'boulder', x + 16, top - 1)
  prop(p, world, 'shrub', x + 20, top + 3)
  prop(p, world, 'bush', x - 13, top + 4)
  for (let i = 0; i < 9; i++) {
    const u = x + 11 + i
    const v = top + 4 + Math.floor(grain(i, 2, region) * 3)
    box(p, u, v, 1, 1, i % 2 ? '#fff6ac' : '#f38381')
  }

  // Break the sheet into streamers. The narrowing tails and the moving
  // droplets share a fade so there is no hard horizontal waterline.
  const length = mist - lip
  for (let i = -6; i <= 6; i++) {
    const u = x + i
    const { z, height } = shelf(isle, region, u)
    const edge = z + height
    const end = mist - Math.abs(i) * 2 - Math.floor(grain(i, 7, region) * 7)
    p.globalAlpha = 1
    for (let v = top + 2; v < edge; v++) {
      const offset = Math.abs(i - Math.round((edge - v) * 0.34))
      if (offset > 6) continue
      box(p, u, v, 1, 1, offset === 6 ? '#abffff' : offset > 3 ? '#55dfed' : '#26bdda')
    }
    const stream = ['#32bce3', '#83fcff', '#57def4', '#229ad3', '#5eebfb'][
      Math.floor(grain(i, 4, region) * 5)
    ]
    for (let v = edge; v < end; v++) {
      const f = (v - edge) / (end - edge)
      const opacity = Math.min(1, (1 - f) * 1.55)
      if (f > 0.66 && grain(i, v, region) > opacity) continue
      p.globalAlpha = Math.round(opacity * 12) / 12
      box(p, u, v, 1, 1, v < edge + 2 ? '#eeffff' : Math.abs(i) === 6 ? '#beffff' : stream)
    }
  }
  p.globalAlpha = 1
  return (dest: Pen, t: number) => {
    dest.translate(-x, -y)
    for (let i = 0; i < 29; i++) {
      const f = (t * (i % 2 ? 1 : 1.5) + i * 0.294) % 1
      const dx = (grain(i, 3, region) - 0.5) * (12 + f * f * 8)
      const v = lip + f * (length - 3)
      dest.globalAlpha = Math.round(12 * Math.min(1, (1 - f) * 1.45)) / 12
      box(dest, x + dx, v, 1, f < 0.62 ? 3 : 1, i % 3 ? '#d6ffff' : '#61e7ff')
    }
    dest.globalAlpha = 1
    for (let i = 0; i < 3; i++) {
      box(dest, x - 5 + i * 4 + Math.sin(Math.PI * t + i) * 2, top + i * 2, 3, 1, '#bbffff')
    }
  }
}
