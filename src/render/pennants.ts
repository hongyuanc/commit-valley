import type { Sprite } from '../art/atlas'
import { box, type Pen } from './pixels'

type Flag = readonly [x: number, y: number, length: number, height: number, mask: number]
export const flags: Partial<Record<Sprite, Flag[]>> = {
  keep: [
    [44, 2, 20, 7, 9],
    [70, 23, 14, 5, 7],
  ],
  tower: [[16, 2, 12, 4, 5]],
}

/** Draw a forked streamer one column at a time. Its leading edge stays fixed to the pole. */
export function pennants(
  p: Pen,
  pieces: Flag[],
  x: number,
  y: number,
  dyes: string[],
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
        const crest = height >= 7 && Math.abs(i - 5) + notch <= 1
        box(
          p,
          x + a + i,
          top + j,
          1,
          1,
          outline ? '#502735' : crest ? '#ffe88e' : j === 1 ? dyes[1] : cloth,
        )
      }
    }
  }
}
