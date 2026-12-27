import { grain } from '../world/random'
import { box, line, type Pen } from './pixels'

const stone = ['#4b4759', '#736372', '#948392', '#b49f9c', '#dec6ac', '#fff0bf']

/** A sunlit retaining wall with a turn in the middle and a stair cut through it. */
export function terrace(p: Pen, center: number, seed: number) {
  for (let x = -59; x <= 59; x++) {
    const y = 112 - Math.round(Math.abs(x - 4) * 0.35)
    const u = x + center
    const h = 11
    const light = x > 4 ? 0 : 1
    box(p, u, y + h, 1, 4, '#2154394a')
    for (let j = 0; j < h; j++) {
      const row = Math.floor(j / 4)
      const joint = (x + row * 4 + 63) % 7
      let tone = light + 2 + (grain(Math.floor((x + row * 4) / 7), row, seed) > 0.75 ? 1 : 0)
      if (joint === 0) tone--
      if (j % 4 === 3 || j === h - 1) tone = 1
      box(p, u, y + j, 1, 1, stone[tone])
    }
    box(p, u, y - 2, 1, 2, stone[1])
    box(p, u, y - 3, 1, 1, stone[5])
    if ((x + 63) % 9 < 5) {
      box(p, u, y - 6, 1, 5, stone[light + 2])
      box(p, u, y - 7, 1, 1, stone[5])
      if ((x + 63) % 9 === 4) box(p, u, y - 6, 1, 4, stone[1])
    }
    if (grain(x, 0, seed) < 0.18) box(p, u, y + h - 1, 2, 2, '#528342')
  }
  for (let j = 0; j < 10; j++) {
    const x = center - 13 - j
    const y = 102 + 2 * j
    line(p, [x - 7, y - 2], [x + 7, y + 3], stone[4])
    line(p, [x - 7, y - 1], [x + 7, y + 4], stone[2])
    for (const [a, b] of [
      [-8, -3],
      [7, 2],
    ]) {
      box(p, x + a, y + b - 1, 3, 4, stone[1])
      box(p, x + a, y + b - 2, 3, 3, stone[3])
      box(p, x + a, y + b - 2, 3, 1, stone[5])
    }
  }
}
