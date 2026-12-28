import { box, oval, type Pen } from '../render/pixels'
import { WIDTH, type World } from '../world/model'
import type { Theme } from '../world/themes'
import { grain } from '../world/random'

const colors = {
  meadow: ['#92cfe6', '#b8e8f5', '#e6faf8', '#fffdec', '#9d362e', '#f97023', '#ffbe24', '#ffffb6'],
  sakura: ['#df87a2', '#f7a0ac', '#ffc6b4', '#ffe6b8', '#8c1b51', '#ee4760', '#ff9569', '#fff4ae'],
  neon: ['#382274', '#5934a0', '#8c4dce', '#ed8cfa', '#341977', '#03abc7', '#03ffff', '#efffff'],
}

/** The two leading edges separate faster than the low clouds. Each lobe
 * keeps a sunlit rim, a blue underside and a hard, stepped silhouette. */
function billow(p: Pen, x: number, y: number, r: number, ink: string[]) {
  const h = Math.round(r * 0.62)
  oval(p, x, y, r, h, ink[3])
  oval(p, x + 1, y + 3, r, h - 1, ink[2])
  oval(p, x + Math.round(r * 0.24), y + Math.round(h * 0.58), r - 3, Math.round(h * 0.73), ink[1])
  oval(p, x - 4, y + Math.round(h * 0.88), r, Math.round(h * 0.37), ink[0])
}

function clouds(p: Pen, theme: Theme, age: number) {
  const ink = colors[theme]
  const part = age < 0 ? -age / 5 : age / 16
  if (part >= 1) return
  for (const side of [-1, 1]) {
    for (let i = 0; i < 13; i++) {
      const r = 24 + Math.round(grain(i, side, 31) * 32)
      const x = 306 + side * (i * 30 + part * part * 440)
      const y = 249 + Math.round(grain(i, side, 11) * 38) - i * 4 + part * 160
      billow(p, x, y, r, ink)
      billow(p, x + side * 17, y + 48, r + 4, ink)
      billow(p, x - side * 13, y + 90, 40, ink)
    }
    for (let i = 0; i < 19; i++) {
      const x = 310 + side * (i * 23 + part * 510)
      const y = 293 + grain(i, 5, 1) * 65 - i * 3 + part * 140
      billow(p, x, y, 17 + (i % 4) * 6, ink)
      box(p, x - 27, y - 1, 31, 2, ink[3])
    }
  }
}

// Keep the world rigid. Its acceleration settles into a two-pixel rebound.
export function lift(age: number) {
  if (age < -5 || age > 13) return 0
  if (age < 0) return Math.round(33 * (1 + Math.cos((age * Math.PI) / 5)))
  return Math.round(
    33 * (1 + Math.cos(Math.PI * Math.min(age / 9, 1))) - 2 * Math.sin((Math.PI * age) / 13),
  )
}

function lantern(p: Pen, x: number, y: number, ink: string[], large: boolean) {
  p.save()
  p.translate(Math.round(x), Math.round(y))
  if (large) p.scale(2, 2)
  oval(p, 0, 0, 9, 10, ink[6] + '20')
  oval(p, 0, 0, 6, 7, ink[6] + '40')
  box(p, -4, -4, 9, 8, ink[4])
  box(p, -3, -5, 7, 11, ink[4])
  box(p, -3, -4, 7, 7, ink[5])
  box(p, -2, -3, 5, 7, ink[6])
  box(p, -1, 0, 3, 4, ink[7])
  box(p, -2, -4, 2, 1, ink[7])
  box(p, -2, 5, 5, 1, ink[4])
  box(p, 0, 6, 1, 3, ink[5])
  box(p, -1, 8, 3, 1, ink[6])
  p.restore()
}

/** Lanterns drift up from the clearing for valleys without a dragon.
 * The seeded release times and drift do not depend on previous frames. */
export function finale(p: Pen, world: World, age: number, origin: number) {
  if (age <= -5 || age >= 34) return
  clouds(p, world.theme, age)
  if (age < 0 || world.progress.earned.dragon) return
  const [u, v] = world.land.fire ?? world.land.seat
  const x = 320 + (world.mirrored ? WIDTH / 2 - u : u - WIDTH / 2) * 0.4
  const ink = colors[world.theme]
  for (let i = 0; i < 13; i++) {
    const side = i % 2 ? 1 : -1
    const time = age - ((i * 7) % 12)
    if (time < 0) continue
    const rise = time / (21 + (i % 6))
    const across = side * (22 + 15 * i + grain(i, world.region, 8) * 14)
    const a = x + across * (0.95 + 0.7 * rise) + Math.sin(i + time / 4) * 8
    const b = origin + v + 82 + lift(age) - rise * 320 + (i % 4) * 9
    if (b < origin - 14 || b > 350) continue
    lantern(p, a, b, ink, i % 3 === 1)
    box(p, a + Math.sin(time) * 4, b + 19, 1, 2, ink[7])
  }
}
