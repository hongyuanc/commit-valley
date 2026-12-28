import type { Theme } from '../world/themes'
import { guardPost } from './streets'
import { bulkhead } from './industry'
import type { Point } from '../world/model'
import { grain, noise } from '../world/random'
import { box, line, oval, type Pen } from './pixels'

const stone = ['#363348', '#53485f', '#77687a', '#998692', '#b49f9c', '#dec6ac', '#fff0bf']
export const granite = ['#343143', '#494059', '#5c526a', '#76667c', '#968396', '#b09fa0', '#d6c0a8']

/** Tapered rock faces beneath a raised shelf. The upper seam is edged
 * with lit turf. Lower down, faults split into separate talus blocks. */
function scarp(p: Pen, [x, y]: Point, seed: number) {
  for (let u = -111; u <= 111; u++) {
    const q = x + u
    const d = Math.abs(u - 2)
    const vein = Math.floor(noise(q / 8, 5, seed) * 9)
    const top = y + 21 - Math.floor(0.225 * d) + Math.floor(noise(q / 6, 4, seed) * 4)
    const depth = Math.round((20 + vein - d * 0.056) * Math.min(1, (112 - Math.abs(u)) / 18))
    const facing = u < 0 ? 1 : 0
    box(p, q, top + depth - 2, 1, 6, '#27345352')
    for (let j = 0; j < depth; j++) {
      const facet = Math.floor((q + Math.floor(j / 7) * 1.4) / 4)
      const level = Math.floor(1.4 + facing + grain(facet, 2, seed) * 2 + vein * 0.18 - j * 0.07)
      box(p, q, top + j, 1, 1, granite[Math.min(6, Math.max(0, level))])
    }
    box(p, q, top + depth - 1, 1, 2, granite[1])
    box(p, q, top - 5, 1, 7, '#74af44')
    box(p, q, top, 1, 1, '#cff06a')
    box(p, q, top + 2, 1, 2 + (vein % 4), '#306645')
    if (vein > 5) box(p, q, top + 2, 1, vein - 3, '#518b3c')
    if (grain(q, 8, seed) < 0.22) {
      const v = top + depth - 3
      box(p, q, v + 2, 5, 2, granite[1])
      box(p, q + 1, v + 1, 3, 2, granite[4 + facing])
      box(p, q + 1, v, 2, 1, granite[6])
    }
  }
}

/** Lit faces, darker mortar and a crenellated parapet. */
export function masonry(
  p: Pen,
  x: number,
  y: number,
  step: number,
  h: number,
  lit: boolean,
  seed: number,
) {
  const sun = lit ? 1 : 0
  box(p, x, y + h, 1, 3, '#203b4a57')
  for (let j = 0; j < h; j++) {
    const row = Math.floor(j / 4)
    const k = step + row * 4
    const tone = sun + 2 + Number(grain(Math.floor(k / 8), row, seed) > 0.6)
    const mortar = j % 4 === 3 || j === h - 1
    box(p, x, y + j, 1, 1, stone[mortar ? 1 + sun : k % 8 === 0 ? tone - 1 : tone])
  }
  box(p, x, y - 2, 1, 2, stone[1])
  box(p, x, y - 3, 1, 1, stone[6])
  if (step % 9 < 5) {
    box(p, x, y - 7, 1, 5, stone[sun + 3])
    box(p, x, y - 8, 1, 1, stone[6])
    if (step % 9 === 4) box(p, x, y - 7, 1, 5, stone[1])
  }
}

function tower(p: Pen, x: number, y: number, dye: string) {
  oval(p, x + 1, y + 3, 10, 4, '#29364461')
  for (let u = -8; u <= 8; u++) {
    const z = y - 19 + Math.round((8 - Math.abs(u)) / 2)
    masonry(p, x + u, z, u + 9, 18, u < 1, 3701)
    if (u === -8 || u === 8) box(p, x + u, z - 1, 1, 19, stone[0])
    box(p, x + u, z - 5, 1, 4, stone[u < 1 ? 4 : 2])
    box(p, x + u, z - 6, 1, 1, stone[6])
    if ((u + 8) % 4 < 3) box(p, x + u, z - 8, 1, 2, stone[u < 1 ? 5 : 3])
  }
  oval(p, x, y - 24, 8, 3, stone[1])
  oval(p, x, y - 25, 7, 2, stone[4])
  for (let u = -7; u <= 7; u += 4) {
    const z = y - 25 + Math.round((7 - Math.abs(u)) / 2)
    box(p, x + u - 1, z - 2, 3, 4, stone[2])
    box(p, x + u - 1, z - 3, 3, 1, stone[6])
  }
  box(p, x - 4, y - 13, 8, 12, stone[1])
  box(p, x - 4, y - 14, 7, 12, dye)
  box(p, x - 4, y - 15, 7, 1, stone[6])
  box(p, x - 1, y - 11, 1, 6, '#ffda70')
  box(p, x - 3, y - 9, 5, 1, '#ffda70')
}

export function terrace(
  p: Pen,
  seat: Point,
  seed: number,
  dye: string,
  theme: Theme,
  royal: boolean,
) {
  const [x, y] = seat
  const neon = theme === 'neon'
  const stairs = neon
    ? ['#161531', '#1f2146', '#464875', '#676893', '#7373a4', '#71a8d9', '#81f7ff']
    : stone
  if (!neon) scarp(p, seat, seed)
  for (let u = -84; u <= 84; u++) {
    const top = y + 14 - Math.round(Math.abs(u - 3) * 0.235)
    if (neon) {
      bulkhead(p, x + u, top, 25, seed)
      box(p, x + u, top, 1, 1, '#bba3f1')
      continue
    }
    masonry(p, x + u, top, u + 86, 12, u < 3, seed)
    if ((u + 84) % 20 < 3) box(p, x + u, top - 1, 1, 13, stone[(u + 84) % 20 === 0 ? 5 : 2])
  }
  for (const d of [-1, 1]) {
    if (theme === 'meadow') tower(p, x + d * 54, y + 13, dye)
    else guardPost(p, x + d * 54, y + 13, 8, theme)
  }
  // A broad stone stair with an intermediate landing and stepped parapets.
  for (let j = 0; j < 25; j++) {
    const u = x - 9 - Math.floor(j * 0.7)
    const v = y + 3 + j * 2
    const landing = j === 11 || j === 12
    line(p, [u - 10, v - 3], [u + 10, v + 3], stairs[landing ? 5 : 6])
    line(p, [u - 10, v - 2], [u + 10, v + 4], stairs[landing ? 5 : 3])
    if (royal) {
      // A runner follows every riser, edged in brass at the landings.
      line(p, [u - 5, v - 1], [u + 5, v + 1], neon ? '#b752bd' : '#e44c31')
      line(p, [u - 5, v], [u + 5, v + 2], neon ? '#5e348e' : '#9b2535')
      for (const side of [-1, 1]) box(p, u + side * 5, v + side, 1, 2, neon ? '#a6f9ff' : '#ffce66')
    }
    for (const side of [-1, 1]) {
      const a = u + side * 10,
        b = v + side * 3
      const h = j % 6 === 0 ? 8 : 4
      box(p, a - 2, b - h, 5, h + 3, stairs[1])
      box(p, a - 2, b - h, 4, h + 2, stairs[side === -1 ? 4 : 3])
      box(p, a - 2, b - h, 2, h, stairs[5])
      box(p, a - 2, b - h - 1, 5, 2, stairs[6])
      if (royal && h === 8) {
        box(p, a - 2, b - h - 6, 5, 6, stairs[0])
        box(p, a - 1, b - h - 5, 3, 4, neon ? '#35d9ff' : '#ff9025')
        box(p, a - 1, b - h - 5, 2, 3, '#fffbaf')
        box(p, a - 1, b - h - 7, 3, 1, stairs[1])
      }
    }
  }
}
