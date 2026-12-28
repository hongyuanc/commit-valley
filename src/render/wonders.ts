import type { World } from '../world/model'
import { skyIslands, type Mooring } from '../world/islets'
import { frames } from '../art/atlas'
import { sheets } from './artwork'
import { box, line, oval, surface, type Pen } from './pixels'
import { grain } from '../world/random'

// Pick a continuous ledge underneath the turf. The span must clear every
// column, the outlet of the river, bridges and outlying settlements.
function ledge({ land, outposts }: World) {
  let best = -Infinity,
    x = 0,
    y = 0
  for (let i = 80; i < 480; i += 2) {
    const top = Math.max(...land.south.slice(i - 23, i + 24))
    const floor = Math.min(
      ...land.south.slice(i - 23, i + 24).map((h, k) => h + land.depth[i - 23 + k]),
    )
    if (top <= 145 || floor <= top + 11) continue
    if (land.river && Math.abs(i - land.river.falls) < 45) continue
    if (outposts.some((o) => Math.abs(i - o.landing[0]) < 42)) continue
    const score = floor - top - Math.abs(i - 280) * 0.06
    if (score > best) {
      best = score
      x = i
      y = Math.round((floor + top) / 2)
    }
  }
  if (x) return { x, y, small: best < 23 }
}
export function caves(world: World) {
  if (!world.wonders.some((w) => w.id === 'hollow')) return
  const place = ledge(world)
  if (!place) return
  const { x, y, small } = place,
    neon = world.theme === 'neon'
  const rock = neon
    ? ['#100d30', '#3b2474', '#505096', '#7c99da', '#50f9ff']
    : ['#271c35', '#53344c', '#815059', '#c98557', '#ffc868']
  const p = surface(64, 40)
  p.translate(32, 20)
  for (const i of [-1, 1, 0]) {
    const u = i * 15,
      v = small ? 4 : 7,
      r = i ? 6 : 9
    for (let a = -r; a <= r; a++) {
      const arc = Math.floor(Math.sqrt(r * r - a * a)) + (small ? 1 : 6)
      box(p, u + a, v - arc, 1, arc, rock[2])
      box(p, u + a, v - arc, 1, 2, rock[a % 3 ? 3 : 1])
      if (Math.abs(a) < r - 1) box(p, u + a, v - arc + 2, 1, arc - 1, rock[0])
    }
    for (let a = -1; a <= 1; a++) {
      const h = 3 + (a === 0 ? 3 : 0)
      box(p, u + a * 3 - 1, v - h, 3, h, rock[1])
      box(p, u + a * 3, v - h + 1, 1, 2, rock[4])
    }
    box(p, u - r, v, 2 * r + 1, 3, rock[1])
    box(p, u - r, v, 2 * r + 1, 1, rock[4])
    for (let a = -r; a <= r; a += 4) box(p, u + a, v - 3, 1, 5, rock[3])
    line(p, [u - r, v - 3], [u + r, v - 3], rock[2])
  }
  return (dest: Pen, t: number | null, mask: boolean) => {
    if (mask) dest.globalCompositeOperation = 'destination-out'
    dest.drawImage(p.canvas, x - 32, y - 20)
    if (mask) dest.globalCompositeOperation = 'source-over'
    if (t === null) return
    for (const i of [-1, 0, 1]) {
      const u = x + i * 15,
        v = y + (small ? -1 : 1)
      const shine = Math.sin(t * Math.PI + i * 2) > 0
      oval(dest, u, v, shine ? 6 : 4, 4, neon ? '#4ddfff40' : '#fa682f46')
      box(dest, u - 1, v - 2, 3, 4, neon ? '#17afff' : '#ff8229')
      box(dest, u, v - 2, 1, 3, shine ? '#ffffd5' : rock[4])
    }
  }
}

export function observatory(world: World, dock: Mooring | null) {
  if (!world.wonders.some((w) => w.id === 'sanctum')) return
  const { theme, land, region } = world
  const perch = skyIslands(world).find((island) => island.purpose === 'beacon')
  const x = perch?.at[0] ?? ((dock?.at[0] ?? land.seat[0]) < 280 ? 515 : 45)
  const neon = theme === 'neon'
  const p = surface(74, 78)
  if (!perch)
    for (let i = -23; i <= 23; i++) {
      const q = 37 + i,
        v = 49 + Math.round((23 - Math.abs(i)) * 0.32)
      const len = 4 + Math.round((23 - Math.abs(i)) * (0.36 + 0.25 * grain(i, 2, region)))
      box(p, q, v, 1, len, '#312445')
      box(p, q, v, 1, len - 2, i % 4 === 0 ? '#60447c' : '#865887')
      box(p, q, v, 1, 2, neon ? '#47e0ff' : '#ffc355')
      box(p, q, 98 - v, 1, 2 * (v - 49) + 1, neon ? '#424171' : '#ffe4a2')
    }
  const [sx, sy, w, h] = frames.observatory
  p.drawImage(sheets[theme].village, sx, sy, w, h, 17, 8, w, h)
  for (let i = 0; i < 196; i++) {
    const a = (i * Math.PI) / 98
    box(
      p,
      37 + 30 * Math.cos(a),
      38 + 9 * Math.sin(a) + 7 * Math.cos(a),
      2,
      1,
      neon ? '#70faff' : '#ffda50',
    )
  }
  return (dest: Pen, t: number) => {
    const a = (t * Math.PI) / 6,
      y = perch ? perch.at[1] - 49 : 5 + Math.round(Math.sin(a * 2) * 3)
    dest.drawImage(p.canvas, x - 37, y)
    for (const offset of [0, Math.PI]) {
      const u = x + 30 * Math.cos(a + offset),
        v = y + 38 + 9 * Math.sin(a + offset) + 7 * Math.cos(a + offset)
      oval(dest, u, v, 4, 4, '#512858')
      oval(dest, u, v, 3, 3, neon ? '#fa70ed' : '#ffb430')
      box(dest, u - 1, v - 1, 3, 2, '#fffed6')
    }
  }
}
