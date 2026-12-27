import type { Theme } from '../world/themes'
import { box, oval, type Pen } from './pixels'

type Skin = Exclude<Theme, 'meadow'>

export function signal(p: Pen, x: number, y: number, theme: Skin, lit: boolean) {
  if (theme === 'neon') {
    box(p, x - 2, y - 3, 5, 7, '#15112d')
    box(p, x - 1, y - 2, 3, 5, lit ? '#f43ab4' : '#287ac2')
    box(p, x - 1, y - 2, 2, 4, lit ? '#ffb8d7' : '#58ebfb')
    box(p, x, y - 1, 1, 2, '#eaf6ff')
    return
  }
  box(p, x - 1, y - 4, 3, 9, '#512339')
  oval(p, x, y, 3, 3, '#722639')
  oval(p, x, y, 2, 3, lit ? '#eb4a2a' : '#b93829')
  box(p, x - 1, y - 2, 2, 5, lit ? '#ffb537' : '#f46721')
  box(p, x - 1, y - 1, 1, 2, lit ? '#fff5ad' : '#ffca59')
}

function eaves(p: Pen, x: number, y: number, width: number) {
  const tiles = ['#2c253e', '#343655', '#40506b', '#657d8b', '#a5b6b8']
  for (let i = -width; i <= width; i++) {
    const turn = Math.abs(i) / width
    const bottom = y - Math.round(turn ** 4 * 3)
    const top = y - 8 + Math.round(turn ** 1.7 * 4)
    box(p, x + i, top, 1, bottom - top + 3, tiles[0])
    box(p, x + i, top + 1, 1, bottom - top, tiles[i % 3 === 0 ? 1 : i < 0 ? 3 : 2])
    box(p, x + i, bottom, 1, 1, i % 3 === 0 ? tiles[2] : tiles[4])
    if (turn < 0.5) box(p, x + i, top, 1, 1, tiles[3])
  }
}

export function guardPost(p: Pen, x: number, y: number, r: number, theme: Skin) {
  if (theme === 'neon') {
    const accent = r > 8 ? '#fb6cb1' : '#48ecfe'
    for (let i = -r; i <= r; i++) {
      const v = y - Math.round(Math.abs(i) / 2)
      box(p, x + i, v - 18, 1, 20, '#181530')
      box(p, x + i, v - 16, 1, 16, i < 0 ? '#685a94' : '#39345e')
      box(p, x + i, v - 14, 1, 6, '#211a42')
      box(p, x + i, v - 13, 1, 2, i % 5 === 0 ? '#2a4d79' : accent)
      if (i % 4 === 0) box(p, x + i, v - 6, 1, 5, '#242649')
    }
    oval(p, x, y - 20, r + 1, 4, '#151330')
    oval(p, x, y - 21, r, 3, '#8581b6')
    box(p, x - 1, y - 31, 3, 11, '#262048')
    box(p, x, y - 30, 1, 8, '#b5aff9')
    box(p, x - 1, y - 32, 3, 3, '#f14376')
    box(p, x, y - 32, 1, 2, '#ffe1af')
  } else {
    for (let i = -r; i <= r; i++) {
      const v = y - Math.round(Math.abs(i) / 3)
      box(p, x + i, v - 17, 1, 19, '#552237')
      box(p, x + i, v - 14, 1, 12, i < 0 ? '#f3d79f' : '#bb8b72')
      if (i % 5 === 0) box(p, x + i, v - 16, 1, 14, i < 0 ? '#cc3b27' : '#902c27')
      box(p, x + i, v - 11, 1, 3, '#6b3747')
      if (i % 3) box(p, x + i, v - 10, 1, 2, '#ffd97a')
    }
    eaves(p, x, y - 15, r + 3)
    signal(p, x, y - 7, theme, true)
  }
}

/** A gateway through the town rim. Profile follows each cliff column. */
export function rampart(p: Pen, foundation: (x: number) => number, cx: number, theme: Skin) {
  const neon = theme === 'neon'
  const shade = neon ? '#272142' : '#532b42'
  for (let x = 43; x < 516; x++) {
    const y = foundation(x)
    box(p, x, y - 5, 1, 12, shade)
    box(p, x, y - 4, 1, 9, neon ? '#454572' : '#dfbb95')
    if (x % 8 < 2) box(p, x, y - 5, 1, 12, neon ? '#282844' : '#9a4939')
    box(p, x, y - 7, 1, 4, neon ? '#262843' : '#343755')
    box(p, x, y - 6, 1, 1, neon ? '#32dbef' : '#8c93a8')
    if (neon && x % 8 > 3) box(p, x, y, 1, 2, x % 40 < 16 ? '#fd9b51' : '#232345')
  }
  for (const pos of [50, 138, cx - 18, cx + 18, 416, 509]) {
    guardPost(p, pos, foundation(pos) + 5, Math.abs(pos - cx) < 22 ? 9 : 6, theme)
  }
  const y = foundation(cx)
  box(p, cx - 12, y - 14, 25, 22, shade)
  for (let j = 0; j < 17; j++)
    box(
      p,
      cx - 10,
      y - 11 + j,
      21,
      1,
      neon ? (j % 4 === 0 ? '#232448' : '#505083') : j % 6 === 0 ? '#59273a' : '#9e3d2e',
    )
  if (neon) {
    for (let i = -11; i <= 11; i++) {
      box(p, cx + i, y - 14, 1, 3, (i + 12) % 6 < 3 ? '#3b2a4e' : '#ffb234')
      if (i % 4 !== 0) box(p, cx + i, y - 9, 1, 2, '#19f7ff')
    }
  } else {
    eaves(p, cx, y - 12, 15)
    box(p, cx - 1, y - 11, 3, 17, shade)
    for (const dx of [-3, 3]) box(p, cx + dx, y - 4, 2, 3, '#ffb849')
  }
}
