import { frames, type Sprite } from '../art/atlas'
import { bank, onLand } from '../world/land'
import { boat, angler } from './harbor'
import type { World, Point, Prop } from '../world/model'
import { grain } from '../world/random'
import { box, oval, type Pen } from './pixels'

/** One loop, in seconds. All motion is a pure function of this clock for frame-accurate exports. */
export const LOOP = 12
export const FPS = 12
const tau = 2 * Math.PI
// Keep translucent particles on a short alpha ramp, like the sprite palette.
const fade = (alpha: number) => Math.round(alpha * 16) / 16

// Inverse mapping keeps the ribs solid when the sails cross the diagonal.
export function sails(p: Pen, [x, y]: Point, t: number) {
  const angle = 0.64 + (t * tau) / LOOP
  const cos = Math.cos(angle),
    sin = Math.sin(angle)
  const wood = '#5b3033'
  for (let dy = -26; dy <= 26; dy++)
    for (let dx = -26; dx <= 26; dx++) {
      const a = (dx / 0.92) * cos + dy * sin
      const b = (-dx / 0.92) * sin + dy * cos
      const long = Math.abs(a) > Math.abs(b)
      const along = Math.round(Math.abs(long ? a : b))
      const across = Math.round(long ? b * Math.sign(a) : -a * Math.sign(b))
      if (along > 25 || across < -1 || across > 6) continue
      if (across > 0 && along < 7) continue
      let c = '#fff5d2'
      if (across === -1 || across === 6 || along === 25 || along === 7) c = wood
      else if (across === 0) c = '#de9850'
      else if ((along - 7) % 6 === 0) c = '#b87942'
      else if (across === 1 || across === 5) c = '#f7cd87'
      box(p, x + dx, y + dy, 1, 1, c)
    }
  oval(p, x, y, 3, 3, '#512939')
  oval(p, x, y, 2, 2, '#b56532')
  box(p, x - 1, y - 1, 2, 2, '#ffdb80')
}

const stack: Partial<Record<Sprite, number>> = {
  cottage: 5,
  inn: -1,
  homestead: 7,
  bakery: -9,
  smithy: -6,
  thatch: 5,
  gables: 7,
  watermill: 8,
  lighthouse: 10,
  forge: 6,
  cabin: -6,
}
export function smoke(p: Pen, prop: Prop, t: number) {
  const [x, y] = prop.at
  const offset = stack[prop.kind]
  if (offset === undefined || (prop.kind !== 'cabin' && x % 4 === 0)) return
  const h = prop.kind === 'lighthouse' ? 48 : frames[prop.kind][3]
  for (let i = 0; i < 4; i++) {
    const phase = (t / 4 + i / 4 + x * 0.36) % 1
    const u =
      x + (prop.flip ? -offset : offset) + phase * phase * 10 + Math.sin(phase * 9 + x) * 1.3
    const v = y - h - Math.round(phase * 18)
    const r = 1 + Math.floor(phase * 3)
    p.globalAlpha = fade((1 - phase) * 0.85)
    oval(p, u, v, r, r, '#fff6d7')
    box(p, u - 1, v - 1, 2, 2, '#fffcf2')
  }
  p.globalAlpha = 1
}

export function birds(p: Pen, t: number) {
  // Two small flocks on opposite sides of the ridge.
  for (let i = 0; i < 5; i++) {
    const x = ((t * 48 + 72 + (i > 2 ? 345 : 0) - i * 12) % 576) - 8
    const y = 32 + 9 * Math.sin((t * tau) / LOOP + i * 0.22) + (i > 2 ? 21 : 0) + (i % 3) * 4
    const flap = [-2, -2, -1, 1, 1, 0][Math.floor(t * 6 + i * 2) % 6]
    box(p, x - 1, y + 1, 3, 1, '#fffcea')
    box(p, x - 1, y, 3, 1, '#305375')
    for (const side of [-1, 1]) {
      box(p, x + side * 2, y + Math.round(flap * 0.55), 1, 1, '#305375')
      box(p, x + side * 3 - (side < 0 ? 1 : 0), y + flap, 2, 1, '#305375')
    }
  }
}

function ducks(p: Pen, px: number, py: number, phase: number) {
  for (let j = 2; j >= 0; j--) {
    const a = phase - j * 0.76
    const x = Math.round(px - 5 + Math.cos(a) * 12)
    const y = Math.round(py + Math.sin(a) * 5.5)
    const direction = Math.sin(a) > 0 ? -1 : 1
    if (j > 0) {
      box(p, x - 1, y + 1, 4, 1, '#89edef')
      box(p, x - 1, y - 1, 3, 2, '#ffce42')
      box(p, x + (direction > 0 ? 0 : -1), y - 2, 2, 2, '#fff7b3')
      box(p, x + direction * 2, y - 1, 1, 1, '#ec7d22')
      continue
    }
    oval(p, x, y + 1, 5, 1, '#2a9cb4')
    box(p, x - 4, y + 1, 6, 1, '#9cebf1')
    box(p, x - 3, y - 1, 6, 2, '#fff1ce')
    box(p, x - 2, y - 2, 5, 2, '#fffcf5')
    box(p, x + direction * 2 - 1, y - 4, 3, 3, '#fffcf5')
    box(p, x + direction * 3, y - 3, 1, 1, '#4b393f')
    box(p, x + direction * 4, y - 2, 1, 1, '#f59428')
    box(p, x - direction * 3, y - 2, 1, 2, '#fff8d8')
  }
}

export function water(p: Pen, { land, identity }: World, t: number) {
  const { south, river, pool, crossings } = land
  if (!pool && !river) return
  const phase = (t * tau) / LOOP
  const count = pool ? (pool.rx > 70 ? 70 : 22) : 42
  for (let i = 0; i < count; i++) {
    const y = pool
      ? pool.at[1] + Math.round((grain(i, 1, 0) - 0.5) * pool.ry * 1.96)
      : 97 + Math.floor(grain(i, 2, 3) * 128)
    const x =
      (pool ? pool.at[0] : river!.center[y]) +
      Math.round(
        (grain(i, 5, 4) - 0.5) * (pool ? pool.rx * 1.88 : 19) + Math.sin(phase * 2 + i) * 2,
      )
    const light = Math.sin(phase * 3 + i * 13)
    if (light < 0 || !onLand(land, x, y) || bank(land, x, y) > -6) continue
    if (crossings.some((c) => Math.abs(y - (c.from[1] + c.to[1]) / 2) < 11)) continue
    if (pool && Math.abs(x - pool.at[0]) > pool.rx - 30 && Math.abs(y - pool.at[1]) < 11) continue
    box(p, x - 2, y, Math.ceil(light * 5), 1, light < 0.5 ? '#69dded' : '#c9ffff')
    if (light > 0.96 && i % 3 === 0) box(p, x, y - 1, 1, 3, '#fcfff8')
  }
  if (pool)
    ducks(p, pool.at[0] - (pool.rx > 70 ? 42 : 0), pool.at[1] + (pool.rx > 70 ? 13 : 0), phase)
  if (pool && pool.rx > 70 && land.kind === 'lake') {
    angler(p, pool.at, pool.rx, phase)
    boat(p, pool.at, identity, phase)
  }
  if (!river) return
  for (let i = 0; i < 26; i++) {
    const x = river.falls + Math.round((grain(i, 1, 21) - 0.5) * 17)
    const y = south[x]
    if (bank(land, x, y) > -3) continue
    const u = (t * 1.5 + i * 0.167) % 1
    box(p, x, y - 1 + u * (280 - y), 1, 3 + (i % 6), i % 3 === 0 ? '#2bbddd' : '#ccffff')
  }
  for (let i = 0; i < 15; i++) {
    const u = (t / 2 + i * 0.151) % 1
    const x = river.falls + (i % 2 ? 1 : -1) * (u * 18 + 4)
    const y = 284 - 14 * Math.sin(u * Math.PI) * grain(i, 2, 4)
    p.globalAlpha = fade(1 - u)
    oval(p, x, y, (i % 3) + 1, 1, '#faffff')
  }
  p.globalAlpha = 1
  ducks(p, river.bend[0], river.bend[1], phase)
}
