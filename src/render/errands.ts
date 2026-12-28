import type { Point, World, Field } from '../world/model'
import type { Theme } from '../world/themes'
import { frames } from '../art/atlas'
import { dry } from '../world/land'
import { sampleRoute } from '../world/roads'
import { box, line, oval, type Pen } from './pixels'
import { villager } from './villagers'
import { companion } from './hearth'
import type { Plot } from './plots'

const ink = '#48273c'
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const stride = (d: number) => Math.floor(d / 1.5) % 4

/** Find a walkable stretch of street near the cottage. Check the space
 * above the feet too so a tree or a house won't hide the pet. */
function meeting(world: World): Point {
  const { land, sites, paths } = world
  if (land.fire) return [land.fire[0] + 15, land.fire[1] + 9]
  const [cx, cy] = (sites.find((s) => s.kind === 'cottage') ?? sites[0]).at
  let best = Infinity
  let point: Point = [cx, cy + 9]
  for (const path of paths) {
    if (path.crossing) continue
    sampleRoute(path, (x, y) => {
      const score = Math.hypot(cx - x, cy - y) + Math.abs(x - 280) * 0.14 - y * 0.45
      if (
        score >= best ||
        !dry(land, x, y, 4) ||
        !dry(land, x - 20, y, 2) ||
        !dry(land, x + 8, y, 2)
      )
        return
      if (
        world.props.some(({ at: [a, b], kind }) => {
          const [, , w, h] = frames[kind]
          return h > 13 && a + w / 2 >= x - 17 && a - w / 2 <= x + 8 && b >= y - 4 && b - h <= y + 4
        })
      )
        return
      best = score
      point = [x, y]
    })
  }
  return point
}

function visit(p: Pen, [x, y]: Point, t: number, world: World) {
  const { theme, personal } = world
  const d = Math.round(clamp((Math.abs(t - 6) - 1.5) / 3) * 12)
  const u = x - 11 - d,
    v = y + 1
  companion(p, x, y, t, theme, personal?.companion)
  villager(
    p,
    { x: u, y: v, step: stride(d), facing: t < 7.5 ? 1 : -1, outfit: 1 },
    theme,
    world.biome,
  )
  if (d === 0) {
    const pat = Math.round(Math.sin(t * Math.PI * 4))
    line(p, [u + 1, v - 5], [u + 6, v - 10 + pat], ink)
    line(p, [u + 1, v - 6], [u + 5, v - 10 + pat], '#438ecc')
    box(p, u + 5, v - 11 + pat, 3, 2, '#ffbc68')
    if (t > 5 && t < 7.4) {
      const b = y - 14 - Math.round((t - 5) * 3)
      for (let i = -3; i <= 3; i++) {
        const h = 6 - Math.abs(i)
        box(p, x + i, b - h, 1, h, '#ac2448')
        box(p, x + i, b - 5 + (i === 0 ? 1 : 0), 1, Math.max(1, h - 2), '#ff4764')
      }
      box(p, x - 2, b - 5, 2, 1, '#fff0ce')
    }
  }
}

function reap(p: Pen, { at: [u, v], size }: Field, t: number, theme: Theme) {
  const carry = t > 4 && t < 9
  const f = t < 4 ? 0 : t < 9 ? clamp((t - 4) / 4) : 1 - clamp((t - 9) / 3)
  const d = Math.round(f * 1.65 * size)
  const x = u - size + d,
    y = v + Math.round(d / 2)
  const bend = t < 4 ? Math.max(0, Math.round(3 * Math.cos(t * Math.PI))) : 0
  villager(p, { x, y: y + bend, facing: t < 9 ? 1 : -1, step: stride(d), outfit: 2 }, theme)
  if (theme !== 'neon') {
    oval(p, x, y - 10 + bend, 5, 1, ink)
    oval(p, x, y - 11 + bend, 5, 1, '#ffcd54')
    box(p, x - 2, y - 14 + bend, 5, 3, '#eda636')
    box(p, x - 2, y - 14 + bend, 4, 1, '#fff7af')
  }
  if (carry) {
    for (let i = -3; i <= 3; i++) {
      const a = x + 5 + i
      line(p, [x + 4, y - 3], [a, y - 11], theme === 'neon' ? '#42e6ff' : '#ea8622')
      box(p, a, y - 12 + (i % 2), 1, 3, theme === 'neon' ? '#ffc2f2' : '#ffec7d')
    }
    box(p, x + 2, y - 6, 6, 2, ink)
    box(p, x + 2, y - 6, 6, 1, '#dd4527')
  } else if (t < 4) {
    line(p, [x + 2, y - 4], [x + 7, y - 7 + bend * 2], ink)
    box(p, x + 6, y - 9 + bend * 2, 3, 4, '#ecc467')
    box(p, x + 7, y - 9 + bend * 2, 2, 3, '#fff8d4')
  }
}

function hammer(p: Pen, [x, y]: Point, t: number, theme: Theme) {
  const phase = t % 3
  const angle = phase > 2 ? 0 : Math.min(1, (phase % 1) ** 3 * 1.55)
  const u = x + 9
  villager(p, { x: u, y, step: 0, facing: -1, outfit: 0 }, theme)
  box(p, x - 4, y - 2, 8, 3, ink)
  box(p, x - 2, y - 6, 5, 5, '#484568')
  box(p, x - 6, y - 7, 12, 3, ink)
  box(p, x - 5, y - 7, 10, 1, '#8995bb')
  box(p, x - 3, y - 8, 6, 2, theme === 'neon' ? '#26e7ff' : '#ff762c')
  box(p, x - 2, y - 8, 3, 1, '#ffff94')
  const head: Point = [u - 3 - 6 * angle, y - 15 + 6 * angle]
  line(p, [u - 3, y - 5], head, '#68293b')
  box(p, head[0] - 2, head[1] - 2, 5, 4, ink)
  box(p, head[0] - 2, head[1] - 2, 5, 2, '#b8c5e8')
  const f = (phase + 0.14) % 1
  if (phase < 2.5 && f < 0.43)
    for (let i = 0; i < 7; i++) {
      box(
        p,
        x + (i - 3) * f * 9,
        y - 8 - ((i % 3) + 2) * Math.sin(f * 7) * 3,
        2,
        2,
        i % 2 ? '#ff7120' : '#fff67e',
      )
    }
}

// The same depth queue as the path walkers, so a passing villager can
// step in front of a farmer and disappear behind the next roof.
export function errands(world: World, lots: Plot[]) {
  const at = meeting(world)
  const rows = [{ y: at[1] + 1, paint: (p: Pen, t: number) => visit(p, at, t, world) }]
  const wheat = world.fields.find((f) => f.crop === 'wheat')
  if (wheat)
    rows.push({ y: wheat.at[1] + wheat.size, paint: (p, t) => reap(p, wheat, t, world.theme) })
  const forge = lots.find((l) => l.prop.kind === 'forge' || l.prop.kind === 'smithy')
  if (forge)
    rows.push({
      y: forge.landing[1] + 2,
      paint: (p, t) => hammer(p, [forge.landing[0], forge.landing[1] + 2], t, world.theme),
    })
  return rows
}
