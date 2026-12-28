import type { World } from '../world/model'
import { box, oval, type Pen } from './pixels'
import { materials } from './masonry'

const clouds = {
  neon: ['#311f5a', '#6043ab', '#586ee0', '#62caff', '#9cffff', '#e5feff'],
  sakura: ['#765481', '#ae75a4', '#d996bc', '#f5bfda', '#ffe2e5', '#fffcef'],
  meadow: ['#4c6994', '#688bc0', '#91c6e8', '#bce9fa', '#e4faff', '#fffef0'],
}

// The back bank curls above the lower bowl. Small wisps wrap the rim.
function cloud({ p, theme, sun }: ReturnType<typeof materials>) {
  const color = clouds[theme]
  const puffs = [
    [-36, -29, 6],
    [-28, -33, 9],
    [-18, -33, 7],
    [9, -34, 9],
    [23, -35, 10],
    [35, -29, 7],
    [-27, -23, 7],
    [-17, -24, 10],
    [0, -26, 10],
    [17, -25, 9],
    [28, -23, 6],
    [-34, -24, 5],
    [-8, -21, 7],
    [9, -22, 7],
  ]
  for (const [x, y, r] of puffs) oval(p, x, y, r + 1, Math.ceil(r * 0.84) + 1, color[0])
  for (const [x, y, r] of puffs) {
    const h = Math.ceil(r * 0.84)
    oval(p, x, y, r, h, color[1])
    oval(p, x, y - 1, r, h - 1, color[2])
    oval(p, x + sun, y - 2, r - 1, h - 2, color[3])
    oval(p, x + sun * 2, y - 3, r - 2, h - 3, color[4])
    oval(p, x + sun * 2, y - h + 2, Math.ceil(r / 2), 1, color[5])
    box(p, x + sun * (r - 2), y - 3, 2, 2, color[5])
  }
  for (const side of [-1, 1]) {
    for (const [x, y, w] of [
      [32, -28, 10],
      [22, -24, 16],
      [13, -21, 10],
    ]) {
      box(p, side * x - (side < 0 ? w : 0), y, w, 1, color[4])
    }
  }
}

export function cloudSpring(p: Pen, world: World, drop: number) {
  const lift = 9
  const end = drop + lift
  p.translate(0, -lift)
  const art = materials(p, world, false)
  const { roof, gold, sun } = art
  cloud(art)
  for (const [h, r] of [
    [-32, 22],
    [-47, 11],
  ]) {
    oval(p, 0, h + 3, r, 5, gold[0])
    oval(p, 0, h + 2, r, 5, gold[2])
    oval(p, 0, h, r, 5, gold[4])
    oval(p, 0, h, r - 2, 4, roof[0])
    oval(p, 0, h, r - 3, 3, '#38cef0')
    for (const side of [-1, 1]) {
      box(p, side * (r - 4) - 1, h + 4, 3, 2, gold[5])
      box(p, side * (r - 6) - 1, h, 3, 1, '#bcfffc')
    }
    box(p, -2, h - 9, 5, 10, roof[0])
    box(p, -1, h - 9, 3, 9, gold[3])
    box(p, sun, h - 8, 1, 8, gold[5])
    oval(p, 0, h - 9, 4, 2, gold[0])
    oval(p, sun, h - 10, 3, 1, gold[4])
  }

  // Each sheet of water curls over the lip and narrows as it falls.
  const streams = [
    [-7, -46, -31, 2],
    [7, -46, -31, 2],
    [0, -31, end, 4],
  ]
  for (const [x, top, bottom, r] of streams) {
    for (let y = top; y < bottom; y++) {
      const fall = y - top
      const width =
        r + Math.max(0, 3 - Math.abs(fall - 3)) - Number(fall > 10) + Math.max(0, y - bottom + 4)
      box(p, x - width, y, width * 2 + 1, 1, '#2585cb')
      box(p, x - width + 1 + sun, y, width + 1, 1, fall < 4 ? '#d4ffff' : '#58e8fa')
      box(p, x + sun * width, y, 1, 1, '#e4ffff')
      if (fall % 6 < 4) box(p, x - sun * width, y, 1, 1, '#9effff')
      if (r > 2 && fall > 4 && fall < 13) {
        for (const side of [-1, 1]) box(p, x + side * 7, y, 1, 1, '#a0ffff')
      }
    }
    oval(p, x, bottom, r + 2, 1, '#ddffff')
  }
  oval(p, 0, end + 1, 13, 3, '#1682b8')
  oval(p, 0, end, 12, 3, '#64f5ef')
  for (const [x, y, r] of [
    [-6, 0, 4],
    [6, -1, 3],
    [1, 0, 6],
    [-3, -2, 3],
  ]) {
    oval(p, x, end + y, r, 2, '#b7ffff')
    oval(p, x, end + y - 1, r - 1, 1, '#ffffff')
  }
  return (dest: Pen, t: number) => {
    dest.translate(0, -lift)
    for (const [u, top, bottom, r] of streams) {
      for (let i = 0; i < 12; i++) {
        const f = (t * (i % 2 ? 1 : 1.5) + i * 0.29) % 1
        const offset = ((i * 5) % (2 * r - 1)) - r + 1
        box(
          dest,
          u + offset,
          top + f * (bottom - top - 4),
          1,
          (i % 3) + 2,
          i % 2 ? '#c1ffff' : '#21bdf3',
        )
      }
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        const f = (i / 9 + t) % 1
        box(dest, side * f * 10, -57 - 32 * f + 42 * f * f, 2, 2, i % 2 ? '#75eeff' : '#fffde8')
        box(dest, side * f * 11, end - 5 * Math.sin(f * Math.PI), 2, 2, '#d7ffff')
        if (i % 2)
          box(dest, side * (6 + (i % 3)), -19 + f * (end + 15), 1, 3, i % 3 ? '#c1ffff' : '#69e7f9')
      }
      const ripple = (t * 1.5) % 1
      box(dest, side * (9 + ripple * 5) - 2, end + ripple * 4, 5, 1, '#c5ffff')
    }
  }
}
