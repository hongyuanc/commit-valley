import type { World } from '../world/model'
import { skyIslands, type SkyIsland } from '../world/islets'
import { mix } from '../world/random'
import { prop as isletProp, slab } from './islets'
import { box, line, oval, surface, type Pen } from './pixels'

function cable({ mast: [x, y], landing: [u, v] }: SkyIsland, f: number) {
  return [Math.round(mix(x, u, f)), Math.round(mix(y, v, f) + 17 * f * (1 - f))] as const
}

/** The cabins run on the exact curve painted from each lift tower to the village.
 * The near end disappears behind the main ridge, like its passengers. */
export function skyways(world: World) {
  const islands = skyIslands(world)
  if (!islands.length) return
  const shrine = world.wonders.some((w) => w.id === 'sanctum')
  const p = surface()
  const { theme, region } = world
  const neon = theme === 'neon'
  const iron = neon ? '#15132e' : '#47283f'
  const oak = neon ? '#554afa' : '#9c4837'
  const rim = neon ? '#38d3ff' : '#e99945'
  const sun = neon ? '#bbfffe' : '#ffe4a0'
  const roof = neon ? '#ee51ad' : theme === 'sakura' ? '#138781' : '#d84929'
  for (const isle of islands) {
    const {
      at: [x, y],
      mast: [u, v],
      purpose,
    } = isle
    const d = Math.sign(u - x)
    slab(p, isle, region, theme, world.biome)
    // Paved loading yard, with a short walk to the lift.
    oval(p, x, y + 2, 19, 6, neon ? '#343059' : '#b58458')
    oval(p, x, y + 1, 18, 5, neon ? '#585e99' : '#ffce84')
    for (let j = 0; j < 5; j++) box(p, x + d * (9 + j * 3) - 2, y + 3 - j, 5, 2, sun)
    if (purpose === 'beacon') {
      if (!shrine) {
        isletProp(p, world, theme === 'sakura' ? 'blossom' : 'fir', x - 19 * d, y)
        isletProp(p, world, 'lighthouse', x - 2 * d, y + 3)
      }
      isletProp(p, world, 'shrub', x - d * 16, y + 7)
      isletProp(p, world, 'rock', x + d * 12, y + 8)
    } else {
      isletProp(p, world, 'market', x - 13 * d, y + 4)
      isletProp(p, world, 'wagon', x + 9 * d, y + 8)
      isletProp(p, world, 'bush', x - d * 20, y + 7)
    }
    for (let i = 0; i < 50; i++) line(p, cable(isle, i / 50), cable(isle, (i + 1) / 50), iron)
    // Braced timber mast with a brass wheel at the head.
    for (const side of [-1, 1]) {
      const foot = u + side * 4
      for (let k = -1; k <= 1; k++) line(p, [foot + k, y + 1], [u + k, v], k === 0 ? rim : iron)
      box(p, foot - 2, y, 5, 3, iron)
      box(p, foot - 1, y, 3, 2, rim)
    }
    box(p, u - 4, y - 6, 9, 2, oak)
    oval(p, u, v, 3, 3, iron)
    oval(p, u, v, 2, 2, rim)
    box(p, u, v - 1, 1, 2, sun)
  }
  return (dest: Pen, t: number | null, mask: boolean) => {
    if (mask) dest.globalCompositeOperation = 'destination-out'
    dest.drawImage(p.canvas, 0, 0)
    if (mask) dest.globalCompositeOperation = 'source-over'
    if (t === null) return
    for (const isle of islands) {
      const a = (t * Math.PI) / 6
      const f = 0.45 + 0.27 * Math.sin(a + (isle.purpose === 'beacon' ? 0 : Math.PI))
      const [u, v] = cable(isle, f)
      box(dest, u - 1, v - 1, 3, 3, iron)
      box(dest, u, v, 1, 1, rim)
      box(dest, u, v + 2, 1, 3, iron)
      box(dest, u - 4, v + 4, 9, 10, iron)
      box(dest, u - 6, v + 5, 13, 2, iron)
      box(dest, u - 5, v + 5, 11, 1, roof)
      box(dest, u - 3, v + 7, 7, 6, oak)
      box(dest, u - 3, v + 7, 3, 3, sun)
      box(dest, u + 1, v + 7, 3, 3, rim)
      box(dest, u - 3, v + 11, 7, 1, rim)
    }
  }
}
