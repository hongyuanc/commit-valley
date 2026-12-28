import type { Theme } from '../world/themes'
import { frames, type Sprite } from '../art/atlas'
import { surface } from './pixels'
import { flags } from './pennants'

// Local variations on the same morning light. Ramps run from shade to sun.
const meadow = {
  grass: ['#64ac50', '#78bb4a', '#90c948', '#a4d44c', '#b6dc56', '#cce369'],
  water: ['#8ee6c2', '#5ad9c5', '#38c7cc', '#24b1c9', '#228fc0'],
  blossom: [0x872d55, 0xc53a67, 0xf86a93, 0xffb2b1],
  leaves: [0x3d9243, 0x5eaa3c, 0x8ec13c, 0xb5d945],
  slate: [0x26345d, 0x2e4783, 0x4062af, 0x5081d0],
}

type Colors = typeof meadow
const colors: Colors[] = [
  {
    // Heather
    grass: ['#4da867', '#67b75c', '#7dc551', '#90d053', '#a4d84f', '#c1df62'],
    water: ['#95edcf', '#6ee3d4', '#34bdd2', '#219ec7', '#297eb3'],
    blossom: [0x733169, 0xa453a3, 0xde83de, 0xffc4e9],
    leaves: [0x40854c, 0x519f41, 0x87c440, 0xc4dc54],
    slate: [0x302953, 0x493878, 0x684ca6, 0x9071d2],
  },
  {
    // Fern
    grass: ['#499f51', '#60b14e', '#7eba3e', '#94ce44', '#abd94c', '#c0e05d'],
    water: ['#9aecc5', '#5de2be', '#36c6c0', '#19adb2', '#208fb2'],
    blossom: [0x993346, 0xd54d56, 0xff8565, 0xffc69c],
    leaves: [0x438941, 0x61a53f, 0xb3c342, 0xd9da50],
    slate: [0x173b53, 0x215b69, 0x2a8180, 0x55b5a5],
  },
  meadow,
  {
    // Honey
    grass: ['#6fa544', '#84b541', '#9dc344', '#b4d04b', '#c6db59', '#e0e26b'],
    water: ['#93eac0', '#5cdbd5', '#36c3d3', '#21aaca', '#2089ba'],
    blossom: [0x903a27, 0xd45925, 0xff9a34, 0xffdb63],
    leaves: [0x8f5729, 0xcc6423, 0xf99d32, 0xffdd59],
    slate: [0x222e5e, 0x324078, 0x476aab, 0x5d9aca],
  },
]

// Each set uses only the actual colors in its sheet. The same four
// regional variations work without applying a filter over the artwork.
const sakura: Colors = {
  grass: ['#639b70', '#80b664', '#98c867', '#b0d571', '#c7e079', '#dae882'],
  water: ['#b8f4d3', '#7bdfcb', '#4ec5c2', '#36a2b0', '#367d9e'],
  blossom: [0xbf4562, 0xe65d7a, 0xf68ba1, 0xffb8bd],
  leaves: [0xac3030, 0xe6412a, 0xfc6734, 0xff9254],
  slate: [0x393560, 0x4c4e77, 0x666a9a, 0x858bc1],
}
const neon: Colors = {
  grass: ['#35385b', '#3b4165', '#464b72', '#4f577e', '#595f87', '#62688f'],
  water: ['#5cfffc', '#22d4f2', '#159ccc', '#2769bf', '#263f92'],
  blossom: [0x97286d, 0xc73594, 0xf53bae, 0xff56cc],
  leaves: [0x1e516c, 0x177891, 0x13a6bf, 0x15dfec],
  slate: [0x24254a, 0x333463, 0x474a7c, 0x63679b],
}
const variants: Record<Theme, Colors[]> = {
  meadow: colors,
  sakura: [
    {
      ...sakura,
      grass: ['#6aa987', '#7fba7c', '#99cf75', '#aeda7b', '#c7e67f', '#dceb91'],
      blossom: [0xad4c80, 0xd46f9c, 0xf396bf, 0xffc2d8],
      slate: [0x333863, 0x485c83, 0x668cae, 0x8dafc8],
    },
    {
      ...sakura,
      leaves: [0xba4c2a, 0xe66423, 0xff9335, 0xffc340],
      slate: [0x263951, 0x365760, 0x507984, 0x7da38b],
    },
    sakura,
    {
      ...sakura,
      grass: ['#799854', '#87ad57', '#a8c060', '#bccd69', '#d5df74', '#e2e88d'],
      blossom: [0xd75168, 0xfb7b82, 0xffaca8, 0xffd2c5],
      slate: [0x46315d, 0x61466a, 0x855878, 0x9d829c],
    },
  ],
  neon: [
    {
      ...neon,
      grass: ['#33385c', '#394162', '#3e4c6c', '#455778', '#516784', '#61718c'],
      leaves: [0x146571, 0x19977c, 0x27d8ac, 0x6affd9],
    },
    {
      ...neon,
      blossom: [0x7131a3, 0x9f41d5, 0xcc60f1, 0xeb83ff],
      slate: [0x1b2a4a, 0x2b3863, 0x3d597c, 0x487997],
    },
    neon,
    {
      ...neon,
      grass: ['#403257', '#4a3b64', '#554471', '#625084', '#725897', '#80639d'],
      blossom: [0xbf325f, 0xde5164, 0xff666d, 0xff9976],
      slate: [0x30254b, 0x49305a, 0x5e487a, 0x785d8f],
    },
  ],
}
const basis = { meadow, sakura, neon }
export const colorsFor = (region: number, theme: Theme = 'meadow') =>
  variants[theme][region % variants[theme].length]
const sheets = new Map<string, HTMLCanvasElement>()

/** Swap only a few named ramps, leaving skin, timber, stone and outlines intact. */
export function localAtlas(source: HTMLImageElement, region: number, theme: Theme, gilded = false) {
  const primary = basis[theme]
  const variant = colorsFor(region, theme)
  const key = theme + ':' + (region % 4) + ':' + gilded
  const ready = sheets.get(key)
  if (ready) return ready
  const p = surface(source.naturalWidth, source.naturalHeight, true)
  p.drawImage(source, 0, 0)
  // The flags are painted at run time so the tips can move independently.
  if (theme === 'meadow')
    for (const kind of ['keep', 'tower'] as const) {
      const [x, y] = frames[kind]
      for (const [u, v, w, , mask] of flags[kind]!) p.clearRect(x + u, y + v, w, mask)
    }
  if (variant === primary && !gilded) {
    sheets.set(key, p.canvas)
    return p.canvas
  }
  const image = p.getImageData(0, 0, source.naturalWidth, source.naturalHeight)
  const pixels = image.data
  function swap(kind: Sprite, ramp: 'blossom' | 'leaves' | 'slate') {
    const [x, y, w, h] = frames[kind]
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) {
        const offset = (j * image.width + i) * 4
        const rgb = (pixels[offset] << 16) | (pixels[offset + 1] << 8) | pixels[offset + 2]
        const index = primary[ramp].indexOf(rgb)
        if (index < 0) continue
        const next = variant[ramp][index]
        pixels[offset] = next >> 16
        pixels[offset + 1] = (next >> 8) & 255
        pixels[offset + 2] = next & 255
      }
    }
  }
  swap('blossom', 'blossom')
  swap('oak', 'leaves')
  if (theme === 'meadow') swap('poplar', 'leaves')
  for (const kind of ['observatory', 'hall', 'smithy', 'cabin'] as const) swap(kind, 'slate')
  if (gilded) {
    // Replace only the clay shingle ramps on the market roofs.
    const terracotta = [
      0xba2933, 0xc0452c, 0xde5325, 0xf57026, 0xff9533, 0xffbb43, 0xa53427, 0xcf4322, 0xf06326,
      0xff9134, 0xffbb4d,
    ]
    const honey = [
      0x993127, 0xd45716, 0xf38810, 0xffb41a, 0xffdf5d, 0xfff59b, 0xad3d22, 0xe36317, 0xffa117,
      0xffd540, 0xfff397,
    ]
    for (let i = 0; i < pixels.length; i += 4) {
      const rgb = (pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2]
      const next = honey[terracotta.indexOf(rgb)]
      if (!next) continue
      pixels[i] = next >> 16
      pixels[i + 1] = (next >> 8) & 255
      pixels[i + 2] = next & 255
    }
  }
  p.putImageData(image, 0, 0)
  sheets.set(key, p.canvas)
  return p.canvas
}
