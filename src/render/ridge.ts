import { frames } from '../art/atlas'
import type { World } from '../world/model'
import { grain } from '../world/random'
import { sheetFor } from './artwork'
import { materials } from './masonry'
import { box, oval, surface, type Pen } from './pixels'
import { cloudSpring } from './spring'

type Art = ReturnType<typeof materials>

// A deep cleft through the foot of the mountain. Each darkening ring
// recedes towards the stream. A broken outer edge meets the talus.
function grotto({ p, theme, sun }: Art, seed: number) {
  const rock =
    theme === 'neon'
      ? ['#100e26', '#211a46', '#323569', '#505399', '#8ca6da', '#b9e0ff']
      : ['#292138', '#43354d', '#675877', '#8d8094', '#b6a4a7', '#f9dea9']
  const depths =
    theme === 'neon'
      ? ['#090e2b', '#2b1258', '#5c1890', '#a332af']
      : ['#19162e', '#222342', '#265374', '#298da1']
  oval(p, 0, 0, 29, 7, rock[2])
  for (let i = -27; i <= 27; i++) {
    const radius = Math.abs(i)
    const light = i * sun > 0 ? 1 : 0
    const irregular = Math.floor(grain(Math.floor(i / 4), 5, seed) * 4)
    const high = Math.floor(Math.sqrt(1 - (i / 27) ** 2) * 25) + irregular
    box(p, i, -high, 1, high + 3, rock[0])
    for (let j = 1; j < high + 3; j++) {
      const facet = Math.floor((i + Math.floor(j / 3) * Math.sign(i)) / 5)
      const step = Math.floor(grain(facet, Math.floor(j / 7), seed) * 2)
      const tone = j === 1 ? 4 : j < 5 ? 3 : j < 10 ? 2 : 1
      box(p, i, j - high, 1, 1, rock[Math.min(5, tone + light - step)])
    }
    if (radius > 15) continue
    const arch = 8 + Math.round(Math.sqrt(225 - i * i) * 0.79) + Math.floor(irregular / 2)
    box(p, i, -arch, 1, arch + 1, rock[0])
    for (let j = 1; j <= arch; j++) {
      const band = Math.min(j - 1, 15 - radius)
      box(p, i, j - arch, 1, 1, depths[band < 3 ? 0 : band < 6 ? 1 : j < arch - 3 ? 2 : 3])
    }
    if (i % 5 === 0) box(p, i, -arch, 1, 3 + irregular, rock[0])
  }
  oval(p, 0, 3, 20, 6, rock[0])
  oval(p, 0, 2, 19, 6, '#448cbe')
  oval(p, 0, 2, 18, 5, '#7cf6eb')
  oval(p, 0, 1, 16, 4, theme === 'neon' ? '#503bd7' : '#168bb2')
  oval(p, 0, 0, 11, 2, depths[2])
  // A narrow spring catches light deep inside the cavern. Shorter
  // crystals in front of it carry that light down to the water.
  const ice =
    theme === 'neon' ? ['#6229bd', '#396aff', '#fa89fe'] : ['#125582', '#169ec1', '#7afff6']
  for (let i = -6; i <= 6; i++) {
    const h = Math.floor(grain(i, 3, seed) * 5)
    box(p, i, -14, 1, h, depths[1])
    if (i % 3 === 0) box(p, i, -14, 1, 2 + h, depths[0])
  }
  for (const [x, y, h, w] of [
    [0, -2, 8, 2],
    [-10, 1, 6, 2],
    [-7, 1, 4, 1],
    [9, 1, 9, 2],
    [12, 1, 6, 1],
    [6, 1, 5, 1],
  ]) {
    for (let j = -w; j <= w; j++) {
      const high = h - Math.abs(j)
      box(p, x + j, y - high, 1, high, ice[j * sun < 0 ? 0 : 1])
      if (j === 0) box(p, x, y - h, 1, h - 2, ice[2])
    }
    box(p, x - w, y, w + 2, 1, ice[2])
  }
  for (const side of [-1, 1]) {
    for (const [x, y, r] of [
      [25, 3, 5],
      [29, 4, 3],
      [21, 6, 3],
      [17, 7, 2],
      [12, 8, 2],
    ]) {
      const u = side * x
      oval(p, u, y, r, r - 1, rock[0])
      oval(p, u, y - 1, r - 1, r - 2, rock[2])
      box(p, u + sun - r + 2, y - r + 1, r, 1, rock[4])
    }
  }
}

function mountain(p: Pen, world: World) {
  const art = materials(p, world, false)
  const [sx, sy, w, h] = frames.peak
  p.drawImage(sheetFor('peak', world.theme), sx, sy, w, h, -43, -74, 86, 74)
  grotto(art, world.region)
  // Both lanterns stand on the rock rim. The castle remains on its own hill.
  const y = -9
  for (const x of [-18, 18]) {
    box(p, x - 1, y, 3, 14, art.wall[0])
    box(p, x - 2, y - 3, 5, 8, art.wall[0])
    box(p, x - 3, y - 4, 7, 2, art.roof[0])
    box(p, x - 2, y - 5, 5, 1, art.gold[3])
    box(p, x - 1, y - 2, 3, 6, art.gold[2])
  }
  return (dest: Pen, t: number) => {
    for (const x of [-18, 18]) {
      oval(dest, x, y, 5, 5, world.theme === 'neon' ? '#ff37dd30' : '#ff851b35')
      box(dest, x - 1, y - 2, 2, Math.sin(t * Math.PI * 3 + Math.sign(x)) > 0 ? 5 : 4, art.gold[5])
    }
    box(dest, 0, -10 + ((t * 2) % 1) * 6, 1, 2, '#eefffe')
    for (let i = 0; i < 6; i++) {
      const f = (i / 6 + t * 0.5) % 1
      box(dest, Math.sin(i * 4 + t * Math.PI) * 9, f * 6, 3, 1, i % 2 ? '#a0ffff' : '#5adfea')
    }
  }
}

/** Use the reserved summit plot for a single regional backdrop. Keep
 * moving lights and water in the same depth pass as their source. */
export function ridge(world: World) {
  const { land } = world
  if (land.young || (land.kind !== 'mountain' && land.kind !== 'lake')) return
  const prop = world.props.find((p) => p.kind === 'peak')
  if (!prop) return
  const [x, y] = prop.at
  const p = surface(112, 106)
  p.translate(56, 94)
  const motion = land.kind === 'mountain' ? mountain(p, world) : cloudSpring(p, world, x, y)
  if (!motion) return
  const draw = (dest: Pen, t: number | null, mask: boolean) => {
    dest.save()
    dest.translate(x, y)
    if (mask) dest.globalCompositeOperation = 'destination-out'
    dest.drawImage(p.canvas, -56, -94)
    if (t !== null) {
      dest.globalCompositeOperation = 'source-over'
      motion(dest, t)
    }
    dest.restore()
  }
  return { prop, draw }
}
