import type { Theme } from '../world/themes'
import { rampart, signal } from './streets'
import type { Land, Point, World } from '../world/model'
import { grain } from '../world/random'
import { box, oval, type Pen } from './pixels'
import { masonry } from './terrace'

const sandstone = ['#a06952', '#c78964', '#dda478', '#ebba89', '#f6d395', '#ffe3ac']
const brick = ['#453546', '#705166', '#956563', '#c38970', '#efb276', '#ffe8af']

/** Tile the plaza in the same projected units as the surrounding fields. */
export function plaza(p: Pen, [x, y]: Point, seed: number, theme: Theme) {
  const paving =
    theme === 'neon'
      ? ['#151333', '#343364', '#4b4876', '#5b558a', '#7668a2', '#56bdda']
      : theme === 'sakura'
        ? ['#975760', '#b37668', '#d18f7f', '#e4ad94', '#f4c493', '#ffe2ba']
        : sandstone
  for (let v = -33; v <= 33; v++) {
    for (let u = -66; u <= 66; u++) {
      const d = Math.abs(u) + 2 * Math.abs(v)
      if (d > 66) continue
      const a = u + 2 * v + 72,
        b = u - 2 * v + 72
      const c = grain(Math.floor(a / 6), Math.floor(b / 6), seed)
      const joint = a % 6 === 0 || b % 6 === 0
      let shade = joint ? 2 : Math.floor(3 + c * 2.3)
      if (d >= 64 || d === 55) shade = 1
      if (d >= 56 && d <= 62) shade = joint ? 2 : 5
      if (d === 42 || d === 44) shade = 4
      box(p, x + u, y + v, 1, 1, paving[shade])
    }
  }
  for (let r = 18; r >= 12; r -= 2) oval(p, x, y, r, r / 2, paving[r % 4 === 0 ? 4 : 1])
}

// A small produce counter at each end of the market, with a striped sunshade.
export function counter(p: Pen, x: number, y: number, dye: string, theme: Theme) {
  if (theme === 'neon') {
    const light = x % 2 ? '#ee3abf' : '#4cdefc'
    box(p, x - 7, y - 12, 15, 14, '#161533')
    box(p, x - 6, y - 8, 13, 6, '#514175')
    box(p, x - 6, y - 11, 13, 4, '#ff9367')
    box(p, x - 8, y - 15, 17, 5, '#2a264c')
    box(p, x - 7, y - 14, 15, 2, light)
    for (const i of [-5, -1, 3]) {
      box(p, x + i, y - 9, 2, 2, '#3e2c49')
      box(p, x + i, y - 4, 2, 2, '#f53bae')
    }
    return
  }
  oval(p, x + 2, y + 2, 11, 3, '#49344960')
  box(p, x - 7, y - 12, 16, 9, brick[0])
  for (const i of [-7, 7]) {
    box(p, x + i - 1, y - 15, 3, 16, brick[0])
    box(p, x + i, y - 15, 1, 16, '#eb9d49')
  }
  box(p, x - 7, y - 4, 16, 7, '#643637')
  for (let i = -6; i <= 7; i++) box(p, x + i, y - 3, 1, 5, brick[i % 4 === 0 ? 2 : 3])
  box(p, x - 7, y - 4, 16, 1, '#ffcd72')
  for (let i = -6; i <= 6; i += 3) {
    box(p, x + i, y - 6, 3, 2, i < 0 ? '#e4412c' : '#90cd31')
    box(p, x + i, y - 7, 2, 1, '#ffec68')
  }
  for (let i = -6; i <= 6; i += 4) {
    box(p, x + i, y - 3, 3, 3, brick[2])
    box(p, x + i, y - 3, 1, 3, brick[4])
  }
  for (let i = -9; i <= 9; i++) {
    const stripe = Math.floor((i + 9) / 3) % 2 === 0
    const h = Math.round(i * 0.22)
    box(p, x + i, y - 18 + h, 1, 9, '#61384a')
    box(p, x + i, y - 17 + h, 1, 7, stripe ? dye : '#fff0b7')
    box(p, x + i, y - 17 + h, 1, 1, stripe ? '#ffbc79' : '#ffffdd')
    box(p, x + i, y - 12 + h, 1, 2, stripe ? '#843f53' : '#e79561')
  }
}

function gatehouse(p: Pen, x: number, y: number, size: number, dye: string) {
  // Two differently lit faces and a low hipped roof.
  for (let u = -size; u <= size; u++) {
    const slope = Math.round((size - Math.abs(u)) * 0.4)
    const h = 12 + size
    const v = y + slope - h
    for (let j = 0; j < h; j++) {
      const seam = j % 5 === 4 || (u + Math.floor(j / 5) * 4) % 8 === 0
      const tone = (u < 0 ? 4 : 3) - (seam ? 1 : 0)
      box(p, x + u, v + j, 1, 1, brick[u === size || u === -size ? 0 : tone])
    }
    box(p, x + u, v - 2, 1, 3, brick[0])
    box(p, x + u, v + 2, 1, 1, brick[5])
    box(p, x + u, v + h - 1, 1, 2, brick[1])
  }
  for (const side of [-1, 1]) {
    box(p, x + side * 5, y - size + 1, 2, 6, brick[0])
    box(p, x + side * 5 + 1, y - size + 1, 1, 4, '#ffcb59')
  }
  for (let j = 0; j <= size + 2; j++) {
    const r = Math.round(j * 0.94)
    for (let i = -r; i <= r; i++) {
      const top = y - 13 - size * 2 + j + Math.round((r - Math.abs(i)) * 0.38)
      const edge = i === r || i === -r
      const shingle = (i + (j % 3) * 2) % 5 === 0
      const fill = i < 0 ? (shingle ? '#ef893b' : '#cd512e') : shingle ? '#b64234' : '#893144'
      box(p, x + i, top, 1, 2, edge || j >= size + 1 ? '#613043' : i === 0 ? '#ffc05b' : fill)
    }
  }
  const top = y - 13 - size * 2
  box(p, x - 1, top - 12, 2, 13, brick[0])
  box(p, x - 1, top - 13, 2, 2, '#ffe177')
  for (let i = 0; i < 12; i++) {
    const dy = Math.round(Math.sin(i / 2.8))
    box(p, x + 1 + i, top - 11 + dy, 1, 5, '#612741')
    box(p, x + 1 + i, top - 10 + dy, 1, 3, i === 3 ? '#ffdf6e' : dye)
  }
}

function promenade(p: Pen, { south, square }: Land, seed: number, dye: string, theme: Theme) {
  const cx = square![0] - 26
  const foundation = (x: number) => {
    let n = 0
    for (let u = -4; u <= 4; u++) n += south[x + u]
    return Math.round(n / 9)
  }
  if (theme !== 'meadow') return rampart(p, foundation, cx, theme)
  for (let x = 43; x < 516; x++) {
    const y = foundation(x)
    masonry(p, x, y - 7, x, 13, foundation(x - 4) < foundation(x + 4), seed)
    if (x % 31 > 26) {
      box(p, x, y - 6, 1, 15, brick[x % 31 === 27 ? 4 : 1])
      box(p, x, y - 8, 1, 2, brick[5])
    }
  }
  for (const pos of [50, 138, cx - 18, cx + 18, 416, 509]) {
    gatehouse(p, pos, foundation(pos) + 4, Math.abs(pos - cx) < 22 ? 10 : 8, dye)
  }
  const y = foundation(cx)
  for (let i = -10; i <= 10; i++) {
    const v = Math.round(Math.sqrt(100 - i * i))
    box(p, cx + i, y - 4 - v, 1, v + 12, brick[1])
    box(p, cx + i, y - 3 - v, 1, 3, brick[5])
    box(p, cx + i, y - v, 1, v + 7, '#4b3035')
    if (Math.abs(i) < 8) box(p, cx + i, y + 2 - v, 1, v + 5, i % 4 === 0 ? '#673638' : '#a75a35')
  }
  box(p, cx - 8, y + 1, 17, 2, '#513742')
  box(p, cx - 8, y + 5, 17, 2, '#513742')
}

export function town(p: Pen, world: World, dyes: string[]) {
  const [x, y] = world.land.square!
  plaza(p, [x, y], world.region, world.theme)
  if (world.stats.active >= 15) {
    counter(p, x - 50, y + 11, '#2d9b9b', world.theme)
    counter(p, x + 50, y + 11, dyes[1], world.theme)
  }
  if (world.progress.stage.level >= 4) promenade(p, world.land, world.region, dyes[1], world.theme)
}

/** A string of festival flags sags between its supports. */
export function bunting(p: Pen, [cx, cy]: Point, t: number, dyes: string[], theme: Theme) {
  const left = cx - 66,
    right = cx + 66
  for (const x of [left, right]) {
    if (theme === 'neon') {
      box(p, x - 2, cy - 45, 4, 47, '#231943')
      box(p, x - 1, cy - 45, 1, 43, '#7c77ab')
      signal(p, x, cy - 44, theme, false)
      continue
    }
    box(p, x - 1, cy - 43, 3, 43, '#603744')
    box(p, x - 1, cy - 42, 1, 41, '#eca657')
    box(p, x - 2, cy - 46, 5, 5, '#874432')
    box(p, x - 1, cy - 46, 3, 3, '#ffda5e')
    box(p, x - 3, cy - 2, 7, 4, '#935039')
  }
  for (let i = 0; i <= right - left; i++) {
    const x = left + i
    const u = (x - cx) / 66
    const y = cy - 43 + Math.round((1 - u * u) * 12)
    box(p, x, y, 1, 1, theme === 'neon' ? '#141133' : '#723e46')
    const j = (i + 2) % 12
    if (theme !== 'meadow') {
      if (j === 5 && i > 4 && i < 128) {
        const sway = Math.round(Math.sin(Math.PI * t + i * 0.3))
        box(p, x, y, 1, 3, theme === 'sakura' ? '#622948' : '#231342')
        signal(
          p,
          x + sway,
          y + 5,
          theme,
          theme === 'sakura' ? i % 24 < 12 : Math.cos(i * 0.15 + t * Math.PI) > 0.12,
        )
      }
      continue
    }
    if (j === 0 || j > 9 || i < 3 || i > 129) continue
    const flag = Math.floor((i + 2) / 12)
    const color = [dyes[1], '#ffc84e', '#2a9a9a', '#ff7141', '#f5f5cf'][flag % 5]
    const drop = Math.round(9 - Math.abs(j - 5) * 1.73)
    const breeze = Math.sin(t * Math.PI + flag * 0.7)
    for (let k = 0; k < drop; k++) {
      const shade = k === drop - 1 ? '#953f3d' : k === 0 ? '#ffed92' : color
      box(p, x + Math.round(breeze * k * 0.28), y + k + 1, 1, 1, shade)
    }
  }
}
