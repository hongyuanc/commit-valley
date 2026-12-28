import { frames } from '../art/atlas'
import { springDrop } from '../world/land'
import type { World } from '../world/model'
import { grain } from '../world/random'
import { sheetFor } from './artwork'
import { materials } from './masonry'
import { badge } from './pennants'
import { box, line, oval, surface, type Pen } from './pixels'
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

// The gate grows around the same opening. Its uprights sit in the
// water's stone rim and the lintel follows the local roof tradition.
function pass({ p, theme, sun, wall, roof, gold, identity }: Art) {
  const shrine = theme === 'sakura'
  const r = shrine ? 3 : 5
  for (const side of [-1, 1]) {
    const x = side * 19
    for (let i = -r; i <= r; i++) {
      const a = i * sun
      const tone = Math.abs(i) === r ? 0 : a === r - 1 ? 5 : a >= 0 ? 3 : 1
      box(p, x + i, -37, 1, 41, wall[tone])
      if (!shrine)
        for (let j = -29; j < 0; j += 6) box(p, x + i, j, 1, 1, wall[Math.max(0, tone - 1)])
    }
    for (const y of [-34, -26, -2, 2]) {
      box(p, x - r - 1, y, 2 * r + 3, 3, wall[0])
      box(p, x - r, y, 2 * r + 1, 1, gold[4])
      box(p, x - r, y + 1, 2 * r + 1, 1, gold[1])
    }
    if (theme === 'neon') box(p, x - 1, -30, 2, 27, roof[4])
    if (theme === 'meadow') {
      for (const u of [-5, 0, 5]) box(p, x + u - 1, -43, 3, 6, wall[0])
      for (const u of [-5, 0, 5]) box(p, x + u - 1, -43, 2, 5, wall[4])
    }
  }
  for (let i = -29; i <= 29; i++) {
    const d = Math.abs(i)
    const rise = shrine ? Math.floor(6 * (d / 29) ** 4) : theme === 'neon' ? Math.max(0, d - 23) : 0
    const y = -38 - rise
    box(p, i, y, 1, 7, wall[0])
    box(p, i, y, 1, 1, roof[4])
    box(p, i, y + 1, 1, 2, roof[1])
    box(p, i, y + 4, 1, 2, d > 27 ? gold[3] : wall[3])
    if (d > 24) continue
    box(p, i, -29, 1, 4, wall[0])
    box(p, i, -29, 1, 1, wall[4])
    box(p, i, -28, 1, 2, wall[2])
    if (!shrine && d < 15) {
      const h = Math.floor((d * d) / 28)
      box(p, i, -25, 1, h + 1, wall[0])
      if (h > 0) box(p, i, -25, 1, h, wall[3])
    }
  }
  if (shrine) {
    for (let i = -15; i <= 15; i++) {
      const y = -20 - Math.round((i * i) / 51)
      box(p, i, y, 1, 2, gold[0])
      box(p, i, y, 1, 1, gold[4])
      if (i % 5 === 0) box(p, i, y + 2, 1, 3, gold[5])
    }
  }
  box(p, -5, -36, 11, 12, wall[0])
  box(p, -4, -35, 9, 10, gold[3])
  box(p, -3, -34, 7, 8, roof[1])
  badge(p, 0, -30, identity.emblem, gold[5])
}

function mountain(p: Pen, world: World) {
  const art = materials(p, world, false)
  const [sx, sy, w, h] = frames.peak
  p.drawImage(sheetFor('peak', world.theme), sx, sy, w, h, -43, -74, 86, 74)
  grotto(art, world.region)
  const built = !!world.progress.earned.castle
  if (built) pass(art)
  const lights = built ? 12 : 18
  const y = built ? -18 : -9
  for (const side of [-1, 1]) {
    const x = side * lights
    if (!built) box(p, x - 1, y, 3, 14, art.wall[0])
    else line(p, [x, -26], [x, y], art.wall[0])
    box(p, x - 2, y - 3, 5, 8, art.wall[0])
    box(p, x - 3, y - 4, 7, 2, art.roof[0])
    box(p, x - 2, y - 5, 5, 1, art.gold[3])
    box(p, x - 1, y - 2, 3, 6, art.gold[2])
  }
  return (dest: Pen, t: number) => {
    for (const side of [-1, 1]) {
      const x = side * lights
      oval(dest, x, y, 5, 5, world.theme === 'neon' ? '#ff37dd30' : '#ff851b35')
      box(dest, x - 1, y - 2, 2, Math.sin(t * Math.PI * 3 + side) > 0 ? 5 : 4, art.gold[5])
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
  const drop = springDrop(land)
  const p = surface(112, 102 + drop)
  p.translate(56, 94)
  const motion = land.kind === 'mountain' ? mountain(p, world) : cloudSpring(p, world, drop)
  function draw(dest: Pen, t: number | null, mask: boolean) {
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
  return { prop, depth: y + drop, draw }
}
