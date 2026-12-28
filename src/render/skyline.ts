import { skylinePlan, turretOffsets } from '../world/skyline'
import type { World } from '../world/model'
import { frames } from '../art/atlas'
import { sheets } from './artwork'
import { trim } from './footing'
import { finial, hall, lancet, materials, shaft, spire } from './masonry'
import { badge, pennants } from './pennants'
import { box, line, oval, surface, type Pen } from './pixels'
import type { Plot } from './plots'

type Art = ReturnType<typeof materials>

function clock({ p, roof, gold }: Art, x: number, y: number) {
  oval(p, x, y + 1, 9, 9, roof[0])
  oval(p, x, y, 9, 9, roof[0])
  oval(p, x, y, 8, 8, gold[3])
  oval(p, x, y, 7, 7, gold[0])
  oval(p, x, y, 6, 6, gold[5])
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    box(p, x + 5.5 * Math.cos(a), y + 5.5 * Math.sin(a), 1, 1, gold[1])
  }
  line(p, [x - 3, y - 2], [x, y], roof[0])
  line(p, [x, y], [x + 2, y - 4], roof[0])
  box(p, x, y, 2, 2, gold[2])
}

function sunDisc({ p, roof, gold }: Art, x: number, y: number) {
  for (let i = 0; i < 16; i++) {
    const angle = (Math.PI * i) / 8,
      dx = Math.sin(angle),
      dy = Math.cos(angle)
    const reach = i % 2 ? 11 : 14
    line(p, [x + 8 * dx, y + 8 * dy], [x + reach * dx, y + reach * dy], gold[3])
  }
  oval(p, x, y, 10, 10, roof[0])
  oval(p, x, y, 9, 9, gold[4])
  oval(p, x, y, 7, 7, roof[2])
  for (let u = -2; u <= 2; u++)
    box(p, x + u, y - 6 + Math.abs(u) * 2, 1, 13 - Math.abs(u) * 4, gold[5])
  box(p, x - 5, y, 11, 1, gold[5])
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
  const center = Math.round((lot.door - x) * 0.35)
  if (choice === 'canopy') {
    const [u, v, w, h] = frames.worldTree
    p.drawImage(sheets[theme].rewards, u, v, w, h, -Math.floor(w / 2), -h, w, h)
  } else {
    const sun = choice === 'cathedral'
    const eaves = top + (sun ? 30 : choice === 'spires' ? 24 : 21)
    const r = choice === 'orrery' ? 16 : 13
    shaft(art, center, eaves, r, -18)
    if (choice === 'belfry') {
      spire(art, center, top, r + 3, eaves - top)
      clock(art, center, eaves + 14)
    } else if (choice === 'orrery') {
      dome(art, center, top)
      for (const i of [-1, 0, 1]) lancet(art, center + i * 8, eaves + 6, 10)
    } else {
      spire(art, center, sun ? top + 10 : top, 16, sun ? 20 : 24)
      if (sun) sunDisc(art, center, eaves + 10)
      else {
        for (const i of [-1, 1]) lancet(art, center + i * 7, eaves + 6, 12)
        box(p, center - 1, top - 13, 3, 10, roof[0])
        box(p, center, top - 13, 1, 10, gold[4])
        for (let u = -4; u <= 4; u++) {
          const h = 18 - Math.abs(u)
          box(p, center + u, eaves + 6, 1, h, wall[0])
          if (Math.abs(u) < 4) {
            box(p, center + u, eaves + 6, 1, h - 1, identity.dyes[u < 0 ? 0 : 1])
            box(p, center + u, eaves + 4 + h, 1, 1, gold[4])
          }
        }
        badge(p, center, eaves + 11, identity.emblem, gold[5])
        box(p, center - 4, eaves + 5, 9, 1, gold[4])
      }
    }
    if (plan.turretTop !== undefined)
      for (const u of turretOffsets) {
        const v = plan.turretTop - y
        shaft(art, u, v + 16, 7, -18)
        spire(art, u, v, 10, 16)
        lancet(art, u, v + 21)
        if (sun) lancet(art, u, v + 36)
      }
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
