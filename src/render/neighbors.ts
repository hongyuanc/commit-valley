import type { Neighbor, World } from '../world/model'
import type { Theme } from '../world/themes'
import { grain } from '../world/random'
import { ramps } from './footing'
import { box, line, oval, type Pen } from './pixels'
import { counter } from './town'
import { signal } from './streets'

const clay = ['#452333', '#802d2d', '#ad3c25', '#dd5c28', '#ff9942', '#ffe28c']
const slate = ['#302442', '#3e385e', '#46587c', '#537ba2', '#86b7bc', '#fbe3ab']
const straw = ['#502337', '#8b3e21', '#ae571c', '#df8920', '#ffc23c', '#ffe68a']
const jade = ['#362343', '#27455a', '#356278', '#398b8e', '#82d2bd', '#ffe9bb']
const neon = ['#110e2f', '#252149', '#393372', '#4857aa', '#29cdef', '#a1fffc']

// Roof ridge and both wall plates recede at two pixels to one.
// The half-timbered end faces the light even in a reflected valley.
function house(p: Pen, x: number, y: number, theme: Theme, variant: number) {
  const metal = theme === 'neon'
  const tile = metal
    ? neon
    : theme === 'sakura'
      ? variant === 0
        ? slate
        : jade
      : [slate, clay, clay, straw][variant]
  const { beam, stone } = ramps[theme]
  const pane = metal ? '#5fffff' : '#ffbd48'
  const wall = variant === 1 ? 11 : variant === 3 ? 8 : 10
  const eave = y - wall
  // Warm gable, recessed door, cooler side wall.
  for (let i = -9; i <= 9; i++) {
    const foot = y - Math.floor(Math.abs(i) / 2)
    const top = foot - wall - (i < 0 ? Math.max(0, 8 - Math.abs(i + 5) * 2) : 0)
    const post = i === 0 || Math.abs(i) === 9 || i === 6
    box(p, x + i, top, 1, foot - top + 1, beam[0])
    box(p, x + i, top + 1, 1, foot - top - 2, post ? beam[1] : stone[i < 0 ? 6 : 3])
    box(p, x + i, foot - 1, 1, 1, stone[i < 0 ? 3 : 2])
    box(p, x + i, foot - wall + 1, 1, 1, beam[1])
  }
  box(p, x - 7, y - 9, 5, 7, beam[0])
  box(p, x - 6, y - 8, 3, 6, beam[2])
  box(p, x - 6, y - 8, 2, 2, pane)
  box(p, x - 7, y - 2, 6, 1, stone[5])
  box(p, x - 6, eave - 5, 3, 3, beam[1])
  box(p, x - 5, eave - 5, 1, 2, pane)
  for (const i of [2, 6]) {
    const v = y - 7 - i / 2
    box(p, x + i, v, 3, 4, beam[0])
    box(p, x + i + 1, v + 1, 1, 2, pane)
    box(p, x + i, v + 4, 3, 1, beam[4])
  }
  for (let i = -9; i <= 9; i++) {
    const foot = y - Math.floor(Math.abs(i) / 2)
    box(p, x + i, foot, 1, 2, stone[0])
    box(p, x + i, foot, 1, 1, stone[i % 4 === 0 ? 2 : i < 0 ? 4 : 3])
  }
  line(p, [x - 8, y - 2], [x - 3, y + 1], stone[5])
  if (!metal) {
    box(p, x + 4, y - 2, 6, 2, '#335543')
    box(p, x + 5, y - 3, 4, 2, '#83aa36')
    box(p, x + 6, y - 3, 2, 1, theme === 'sakura' ? '#ff85b2' : '#ffce3f')
  }
  const pitch = metal ? 3 : variant === 3 ? 6 : 7
  const peak = eave - 3 - pitch
  for (let i = -6; i <= 6; i++) {
    const top = peak + Math.round((Math.abs(i) * pitch) / 6) + Math.floor(i / 2)
    box(p, x - 5 + i, top, 1, 3, tile[0])
    box(p, x - 5 + i, top + 1, 1, 1, tile[4])
  }
  // Shingles, staggered by course, on the long roof plane.
  for (let j = 0; j <= pitch + 3; j++) {
    const u = Math.round((6 * j) / (pitch + 3))
    for (let i = 0; i <= 10; i++) {
      const v = peak + j - Math.floor(i / 2)
      const seam = j % 3 === 2 || (i + Math.floor(j / 3) * 2) % 5 === 0
      const tone = i === 10 || j === pitch + 3 ? 0 : j === 0 ? 5 : i === 0 ? 4 : seam ? 2 : 3
      box(p, x - 5 + u + i, v, 1, 2, tile[tone])
    }
  }
  line(p, [x - 11, eave - 6], [x - 5, peak], tile[0])
  line(p, [x - 5, peak], [x + 1, eave], tile[0])
  line(p, [x - 5, peak - 1], [x + 5, peak - 6], tile[0])
  if (theme === 'sakura') {
    for (const i of [-11, 10]) box(p, x + i, eave - 8, 2, 3, tile[4])
    signal(p, x - 8, y - 6, theme, true)
  } else if (variant === 3 && !metal) {
    for (let i = 0; i <= 8; i += 2) box(p, x + 1 + i, eave - Math.floor(i / 2), 2, 1, tile[4])
  } else {
    const v = peak - 7
    box(p, x + 3, v, 4, 7, stone[0])
    box(p, x + 4, v + 1, 2, 5, stone[3])
    box(p, x + 2, v, 6, 2, stone[1])
    box(p, x + 3, v, 4, 1, metal ? '#ff69bd' : stone[6])
    if (metal) line(p, [x + 1, eave - 2], [x + 10, eave - 7], tile[4])
  }
}

function stack(p: Pen, x: number, y: number, theme: Theme, hay: boolean) {
  const power = theme === 'neon'
  const wood = power
    ? neon
    : hay
      ? ['#6c392d', '#a65b24', '#ce7922', '#eb9f26', '#ffcc44', '#fff398']
      : ramps[theme].beam
  if (!hay || power) {
    const ends = [
      [-6, -3],
      [-1, -1],
      [-4, -6],
    ]
    for (const [a, b] of ends) {
      for (let j = 0; j < 6; j++) {
        const u = x + a + j * 2,
          v = y + b - j
        box(p, u - 2, v - 5, 5, 6, wood[0])
        box(p, u - 2, v - 4, 5, 4, j === 3 ? wood[1] : wood[2])
        box(p, u - 1, v - 4, 3, 1, wood[4])
      }
    }
    for (const [a, b] of ends) {
      oval(p, x + a, y + b - 2, 3, 3, wood[0])
      oval(p, x + a, y + b - 2, 2, 2, wood[4])
      box(p, x + a, y + b - 2, 1, 1, wood[1])
    }
    return
  }
  for (const [dx, dy, r] of [
    [-3, -2, 7],
    [4, 0, 5],
  ]) {
    for (let j = 0; j < r + 5; j++) {
      const w = Math.round(r * Math.sqrt(1 - (j / (r + 5)) ** 2))
      const v = y + dy - j
      box(p, x + dx - w, v, 2 * w + 1, 1, wood[0])
      for (let i = 1 - w; i < w; i++) {
        const light = (i + j * 2) % 5 === 0 ? 1 : 0
        box(p, x + dx + i, v, 1, 1, wood[j === 5 ? 1 : i < 0 ? 4 + light : 2 + light])
      }
    }
    box(p, x + dx - 1, y + dy - r - 6, 2, 3, wood[1])
  }
}

export function doorShadows(p: Pen, world: World) {
  p.save()
  p.globalCompositeOperation = 'source-atop'
  const d = world.mirrored ? -1 : 1
  for (const {
    at: [x, y],
    kind,
  } of world.neighbors) {
    const home = kind === 'house'
    oval(
      p,
      x + d * (home ? 4 : 2),
      y - 1,
      home ? 15 : 11,
      home ? 6 : 4,
      world.theme === 'neon' ? '#130f347d' : '#27344e55',
    )
    oval(p, x, y - 1, 9, 3, '#36253d55')
  }
  p.restore()
}

export function neighbor(p: Pen, world: World, { kind, at: [x, y] }: Neighbor) {
  p.save()
  p.translate(x, y)
  if (world.mirrored) p.scale(-1, 1)
  if (kind === 'stall') counter(p, 0, -2, '#29928a', world.theme)
  else if (kind === 'house') house(p, 0, 0, world.theme, Math.floor(grain(x, y, world.region) * 4))
  else stack(p, 0, 0, world.theme, kind === 'hay')
  p.restore()
}
