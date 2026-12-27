import { crest } from '../art/crest'
import type { Theme } from '../world/themes'
import { emblems, type Identity } from '../world/identity'
import { oval } from './pixels'
import type { Sprite } from '../art/atlas'
import { box, type Pen } from './pixels'

type Flag = readonly [x: number, y: number, length: number, height: number, mask: number]
export const flags: Partial<Record<Sprite, Flag[]>> = {
  keep: [[39, 2, 14, 5, 9]],
  tower: [[16, 2, 12, 4, 5]],
}

/** Draw a forked streamer one column at a time. Its leading edge stays fixed to the pole. */
export function pennants(
  p: Pen,
  pieces: Flag[],
  x: number,
  y: number,
  { dyes, emblem }: Identity,
  seconds: number,
) {
  for (const [a, b, length, height] of pieces) {
    const wind = Math.PI * seconds + x * 0.113 + b * 0.19
    const cut = Math.floor((height - 1) / 2)
    for (let i = 0; i < length; i++) {
      const u = Math.min(1, i / (length - cut - 1))
      const wave = u * Math.sin(u * 6 - wind) * 1.4
      const top = y + b + Math.round(u * 2 + wave)
      const cloth = Math.cos(u * 6 - wind) > 0.18 ? dyes[1] : dyes[0]
      const end = i + cut - length
      for (let j = 0; j < height; j++) {
        const notch = Math.abs(j - (height - 1) / 2)
        if (end >= 0 && notch < end + 0.5) continue
        const outline = j === 0 || j === height - 1 || notch < end + 1.5
        const crest =
          height >= 7 && i >= 3 && i < 8 && (emblems[emblem][j - 1] & (1 << (7 - i))) !== 0
        box(
          p,
          x + a + i,
          top + j,
          1,
          1,
          outline ? '#502735' : crest ? '#fff8ae' : j === 1 ? dyes[1] : cloth,
        )
      }
    }
  }
}

export function badge(p: Pen, x: number, y: number, emblem: Identity['emblem'], color: string) {
  const rows = emblems[emblem]
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 5; i++) {
      if (rows[j] & (1 << (4 - i))) box(p, x + i - 2, y + j - 2, 1, 1, color)
    }
}

/** A little embroidered standard by the front door when there's no roof flag. */
export function standard(p: Pen, x: number, y: number, value: Identity, t: number, theme: Theme) {
  const { dyes, emblem } = value
  if (theme !== 'meadow') {
    const neon = theme === 'neon'
    const ink = neon ? '#17132f' : '#61333a'
    const glow = neon ? '#60f4fe' : '#ffba56'
    oval(p, x + 1, y, 5, 1, '#21153995')
    if (neon) {
      box(p, x - 4, y - 4, 9, 4, ink)
      box(p, x - 3, y - 4, 7, 1, glow)
      for (let i = 0; i < 8; i++) box(p, x - 2 - i, y - 5 - i, 5 + 2 * i, 1, '#6be7ff29')
    } else {
      box(p, x - 1, y - 27, 3, 27, ink)
      box(p, x, y - 26, 1, 24, '#eb8341')
      box(p, x - 2, y - 2, 5, 2, ink)
      box(p, x - 5, y - 26, 11, 2, ink)
      box(p, x - 4, y - 26, 9, 1, glow)
    }
    const base = y - 25 + (neon ? Math.round(1.5 * Math.sin(t * Math.PI)) : 0)
    crest(value, (a, b, c) => box(p, x - 8 + a, base + b, 1, 1, c), theme)
    return
  }
  oval(p, x + 1, y, 5, 1, '#2d354b7f')
  box(p, x - 1, y - 27, 3, 27, '#58343a')
  box(p, x, y - 26, 1, 24, '#de8e42')
  box(p, x - 2, y - 3, 5, 3, '#654047')
  box(p, x - 1, y - 3, 3, 2, '#d69550')
  box(p, x - 6, y - 23, 13, 2, '#54343b')
  box(p, x - 7, y - 23, 15, 1, '#ffc35e')
  oval(p, x, y - 26, 2, 2, '#73334a')
  box(p, x - 1, y - 27, 3, 2, '#ffcc4b')
  box(p, x - 1, y - 27, 2, 1, '#fffbba')
  for (let i = -5; i <= 5; i++) {
    const h = 16 - Math.abs(i)
    for (let j = 0; j < h; j++) {
      const u = x + i + Math.round((j / 15) ** 2 * Math.sin(t * Math.PI - j * 0.23) * 1.4)
      const gold = j === h - 2 || Math.abs(i) === 4
      const dye = dyes[j <= 1 || i > 2 ? 0 : 1]
      box(
        p,
        u,
        y - 21 + j,
        1,
        1,
        Math.abs(i) === 5 || j === h - 1 ? '#51293e' : gold ? '#ffcf69' : dye,
      )
    }
  }
  badge(p, x, y - 15, emblem, '#fff6a9')
}
