import { crown } from './trades'
import { skylinePlan } from '../world/skyline'
import type { World } from '../world/model'
import { frames } from '../art/atlas'
import { sheets } from './artwork'
import { trim } from './footing'
import { finial, hall, lancet, materials, shaft, spire } from './masonry'
import { badge, pennants } from './pennants'
import { box, line, oval, surface, type Pen } from './pixels'
import type { Plot } from './plots'

type Art = ReturnType<typeof materials>

// Glass, bezel and hands share the slope of the wall they sit on.
function dial({ p, roof, gold }: Art, x: number, y: number, rose: boolean) {
  for (let u = -6; u <= 6; u++) {
    const v = y + Math.floor(u / 2)
    for (let j = -9; j <= 9; j++) {
      const d = u * u * 2 + j * j
      if (d > 84) continue
      const star = Math.abs(u) * 2 + Math.abs(j) <= 5 || (j === 0 && Math.abs(u) <= 4)
      const tick = (Math.abs(j) === 5 && !u) || (Math.abs(u) === 4 && !j)
      const ink =
        d > 60
          ? roof[0]
          : d > 43
            ? gold[4]
            : d > 36
              ? gold[1]
              : rose
                ? star
                  ? gold[5]
                  : roof[2]
                : tick
                  ? gold[2]
                  : gold[5]
      box(p, x + u, v + j, 1, 1, ink)
    }
  }
  if (!rose) {
    line(p, [x - 2, y - 3], [x, y], roof[0])
    line(p, [x, y], [x + 2, y - 2], roof[0])
    box(p, x, y, 1, 1, gold[2])
  }
}

function turret(world: World, art: Art, lot: Plot, x: number, top: number) {
  shaft(art, x, top + 16, 8, lot)
  if (!crown(art.p, world, x, top, 10, 16)) spire(art, x, top, 10, 16)
  for (const side of [-1, 1]) {
    lancet(art, x + side * 4, top + 19, 8)
    if (top + 42 < -30) lancet(art, x + side * 4, top + 33, 8)
  }
}

function orbit(a: number) {
  return [Math.cos(a) * 24, Math.sin(a) * 6 - Math.cos(a) * 10] as const
}

// The orbit goes behind the dome for half its cycle.
function dome({ p, roof, gold, sun }: Art, x: number, y: number) {
  const cy = y + 12
  for (let i = 0; i < 160; i++) {
    const [u, v] = orbit((Math.PI * i) / 80)
    box(p, x + u, cy + v, 2, 1, gold[3])
  }
  for (let j = 0; j <= 21; j++) {
    const r = Math.round(Math.sqrt(1 - ((21 - j) / 21) ** 2) * 19)
    for (let i = -r; i <= r; i++) {
      const v = y + j - Math.floor((i * i) / 90)
      const c = i * sun
      const shade = c < -0.7 * r ? 1 : c < 0 ? 2 : c < 0.65 * r ? 3 : 2
      const rib = i === 0 || Math.abs(i) === Math.round(0.72 * r)
      const glint = (c - 6) ** 2 + (j - 7) ** 2
      const tile = j % 5 === 0 || (i + Math.floor(j / 5) * 3) % 8 === 0
      const glass = glint < 5 ? 5 : glint < 14 ? 4 : Math.max(1, shade - Number(tile))
      const ink = Math.abs(i) === r ? roof[0] : rib ? gold[c < 0 ? 2 : 4] : roof[glass]
      box(p, x + i, v, 1, 2, ink)
    }
  }
  for (let i = -20; i <= 20; i++) {
    const v = y + 21 - Math.floor((i * i) / 90)
    box(p, x + i, v, 1, 5, roof[0])
    box(p, x + i, v + 1, 1, 1, gold[4])
    box(p, x + i, v + 3, 1, 1, i % 4 ? roof[3] : gold[3])
  }
  finial(p, x, y, gold, roof[0])
  for (let i = 0; i < 80; i++) {
    const [u, v] = orbit((Math.PI * i) / 80)
    box(p, x + u, cy + v, 2, 1, gold[5])
  }
}

/** Assemble the entire landmark once, in native pixels. Every version has
 * a single ground contact, a door on the original walk and one roofline. */
export function hilltop(world: World, lot?: Plot) {
  const plan = skylinePlan(world)
  if (!plan || !lot) return
  const { theme, identity } = world
  const [x, y] = lot.prop.at
  const { choice } = plan
  const top = plan.top - y
  const p = surface(100, 108)
  p.translate(50, 104)
  const art = materials(p, world, choice === 'cathedral')
  const { wall, roof, gold } = art
  const center = plan.turrets ? 3 : Math.round((lot.door - x) * 0.35)
  if (choice === 'canopy') {
    const [u, v, w, h] = frames.worldTree
    p.drawImage(sheets[theme].rewards, u, v, w, h, -Math.floor(w / 2), -h, w, h)
  } else {
    const sun = choice === 'cathedral'
    const eaves = top + (sun ? 30 : choice === 'spires' ? 24 : 21)
    const r = choice === 'orrery' ? 16 : 14
    if (plan.turrets) turret(world, art, lot, plan.turrets[0].dx, plan.turrets[0].top - y)
    shaft(art, center, eaves, r, lot)
    if (choice === 'orrery') {
      dome(art, center, top)
      for (const i of [-11, -5, 5, 11])
        lancet(art, center + i, eaves + 7 - Math.floor(Math.abs(i) / 2), 10)
    } else {
      if (!crown(p, world, center, top, r + 3, eaves - top))
        spire(art, center, top, r + (sun ? 2 : 3), eaves - top)
      for (const i of [5, 11]) lancet(art, center + i, eaves + 6 - Math.floor(i / 2), 13)
      if (sun || choice === 'belfry') dial(art, center - 7, eaves + 11, sun)
      else {
        const mast = world.biome === 'vale' || world.personal?.focal ? 10 : 15
        box(p, center - 1, top - 13, 3, mast, roof[0])
        box(p, center, top - 13, 1, Math.min(14, mast), gold[4])
        for (let u = -4; u <= 4; u++) {
          const h = 18 - Math.abs(u)
          const x = center - 7 + u
          const v = eaves + 3 + Math.floor(u / 2)
          box(p, x, v, 1, h, wall[0])
          if (Math.abs(u) < 4) {
            box(p, x, v, 1, h - 1, identity.dyes[u < 0 ? 0 : 1])
            box(p, x, v + h - 2, 1, 1, gold[4])
          }
          box(p, x, v - 1, 1, 1, gold[4])
        }
        badge(p, center - 7, eaves + 8, identity.emblem, gold[5])
      }
    }
    if (plan.turrets) turret(world, art, lot, plan.turrets[1].dx, plan.turrets[1].top - y)
    hall(art, lot, choice === 'spires')
  }
  p.translate(-x, -y)
  trim(p, world, lot)
  return (dest: Pen, t: number | null, mask: boolean) => {
    function body() {
      if (mask) dest.globalCompositeOperation = 'destination-out'
      dest.drawImage(p.canvas, x - 50, y - 104)
      if (mask) dest.globalCompositeOperation = 'source-over'
    }
    if (t !== null && choice === 'orrery') {
      const angle = (Math.PI * t) / 6
      if (angle <= Math.PI) body()
      const [dx, dy] = orbit(angle)
      const u = x + center + dx,
        v = plan.top + 12 + dy
      oval(dest, u, v, 3, 3, roof[1])
      oval(dest, u, v, 2, 2, roof[4])
      box(dest, u - 1, v - 1, 2, 2, roof[5])
      if (angle > Math.PI) body()
    } else body()
    if (t !== null && choice === 'spires')
      pennants(dest, [[0, 0, 22, 8, 0]], x + center + 1, plan.top - 13, identity, t)
  }
}
