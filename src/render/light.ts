import type { World } from '../world/model'
import { skylinePlan, turretOffsets } from '../world/skyline'
import type { Plot } from './plots'
import type { Personal } from '../world/personal'
import type { Theme } from '../world/themes'
import { random } from '../world/random'
import { box, oval, surface, type Pen } from './pixels'

export type Light = NonNullable<Personal['light']>
const hours = {
  sunset: [
    [187, 123, 190],
    [255, 150, 125],
    [255, 204, 115],
    [255, 223, 176],
  ],
  night: [
    [12, 17, 58],
    [24, 41, 103],
    [56, 77, 154],
    [132, 131, 192],
  ],
}

/** Preserve the painted cloud edges and horizon of each theme, remapping
 * their contrast relative to open sky at the same elevation. */
export function dusk(
  source: HTMLImageElement,
  theme: Theme,
  light: 'sunset' | 'night',
  right: boolean,
) {
  const { naturalWidth: w, naturalHeight: h } = source
  const p = surface(w, h, true)
  p.drawImage(source, 0, 0)
  const pixels = p.getImageData(0, 0, w, h)
  const { data } = pixels
  const night = light === 'night'
  const shades = hours[light]
  for (let y = 0; y < h; y++) {
    const pos = (y / h) * 3,
      row = Math.floor(pos),
      f = pos - row
    const base = shades[row].map((c, i) => c + (shades[row + 1][i] - c) * f)
    // Red best separates the blue and purple skies from their cloud banks.
    const channel = theme === 'sakura' ? 1 : 0
    const samples = []
    for (let x = 0; x < w; x += 13) samples.push(data[(y * w + x) * 4 + channel])
    const sky = samples.sort((a, b) => a - b)[Math.floor(samples.length * 0.22)]
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      const l = (data[i + channel] - sky) / (theme === 'neon' ? 175 : 105)
      for (let j = 0; j < 3; j++)
        data[i + j] =
          base[j] + l * (night ? [54, 69, 92] : [101, 86, 46])[j] + (data[i + j] - 128) * 0.08
    }
  }
  p.putImageData(pixels, 0, 0)
  if (night) {
    const rng = random(1617)
    for (let i = 0; i < 135; i++) {
      const x = rng.int(0, w - 1),
        y = rng.int(4, Math.round(h * 0.68))
      if (i % 15 === 0) {
        box(p, x - 2, y, 5, 1, '#b5adf5')
        box(p, x, y - 2, 1, 5, '#94a2ff')
      }
      box(p, x, y, 1, 1, i % 3 === 0 ? '#fff5cf' : '#a3bff5')
    }
  }
  if (theme !== 'neon') {
    const x = Math.round(w * (right ? 0.91 : 0.09)),
      y = Math.round(h * 0.3)
    for (const r of [26, 20, 16]) oval(p, x, y, r, r, night ? '#bdc5ff12' : '#ffd97033')
    oval(p, x, y, 13, 13, night ? '#d8e7ff' : '#fff5b1')
    if (night) {
      oval(p, x - 3, y + 5, 3, 2, '#b8c9ed')
      oval(p, x - 7, y + 1, 1, 2, '#b8c9ed')
      oval(p, x + 5, y - 4, 4, 3, '#cadbff')
    }
  }
  return p.canvas
}

/** Source-atop keeps the alpha of a transparent cutout intact. The same
 * linear wash can be applied separately to both SVG layers. */
export function shade(p: Pen, light?: Light) {
  if (!light || light === 'morning') return
  p.globalCompositeOperation = 'source-atop'
  box(p, 0, 0, p.canvas.width, p.canvas.height, light === 'night' ? '#10175466' : '#e056382c')
  p.globalCompositeOperation = 'source-over'
}

// Use the same door positions as the stairs. Keep warm light outside the
// blue wash so that the hamlet is readable even at README scale.
export function lamplight(p: Pen, world: World, lots: Plot[], t: number) {
  const { theme, personal, land } = world
  const night = personal?.light === 'night',
    late = night || personal?.light === 'sunset'
  const neon = theme === 'neon'
  const glow = neon ? '#46faff' : '#ffb236'
  const landmark = skylinePlan(world)
  function pool(x: number, y: number, wide: number) {
    oval(p, x, y, wide, Math.max(3, wide >> 1), glow + '1a')
    oval(p, x, y, Math.round(wide * 0.56), Math.max(2, wide >> 2), glow + '35')
  }
  for (const { door, level, prop, half } of lots) {
    if (!half || prop.kind === 'scaffold' || prop.kind === 'market') continue
    if (prop === world.sites[0] && landmark?.choice === 'canopy') continue
    const y = level(door) - 5
    const wave = Math.sin(door + Math.PI * t)
    if (!late && (wave < 0.6 || door % 3)) continue
    if (late) {
      pool(door, y, night ? 14 : 9)
      if (night) oval(p, door, y + 9, 9, 3, '#ffbf422a')
    }
    box(p, door - 1, y - 2, 3, 5, glow)
    box(p, door - 1, y - 2, 2, wave < 0 ? 2 : 4, neon ? '#fffafd' : '#fff7a6')
    if (late && prop === world.sites[0] && landmark?.turretTop !== undefined) {
      for (const dx of turretOffsets) pool(prop.at[0] + dx, landmark.turretTop + 26, 7)
    }
  }
  if (land.fire && late) pool(land.fire[0], land.fire[1] - 4, 18)
}
