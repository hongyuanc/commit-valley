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
  flags: ['#b02735', '#f74839'],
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
    flags: ['#ac2856', '#fa527b'],
  },
  {
    // Fern
    grass: ['#499f51', '#60b14e', '#7eba3e', '#94ce44', '#abd94c', '#c0e05d'],
    water: ['#9aecc5', '#5de2be', '#36c6c0', '#19adb2', '#208fb2'],
    blossom: [0x993346, 0xd54d56, 0xff8565, 0xffc69c],
    leaves: [0x438941, 0x61a53f, 0xb3c342, 0xd9da50],
    slate: [0x173b53, 0x215b69, 0x2a8180, 0x55b5a5],
    flags: ['#b8471c', '#ff8737'],
  },
  meadow,
  {
    // Honey
    grass: ['#6fa544', '#84b541', '#9dc344', '#b4d04b', '#c6db59', '#e0e26b'],
    water: ['#93eac0', '#5cdbd5', '#36c3d3', '#21aaca', '#2089ba'],
    blossom: [0x903a27, 0xd45925, 0xff9a34, 0xffdb63],
    leaves: [0x8f5729, 0xcc6423, 0xf99d32, 0xffdd59],
    slate: [0x222e5e, 0x324078, 0x476aab, 0x5d9aca],
    flags: ['#9b2151', '#ed3767'],
  },
]

export const colorsFor = (region: number) => colors[region % colors.length]
const sheets = new Map<Colors, HTMLCanvasElement>()

/** Swap only a few named ramps, leaving skin, timber, stone and outlines intact. */
export function localAtlas(source: HTMLImageElement, region: number) {
  const variant = colorsFor(region)
  const ready = sheets.get(variant)
  if (ready) return ready
  const p = surface(source.naturalWidth, source.naturalHeight, true)
  p.drawImage(source, 0, 0)
  // The flags are painted at run time so the tips can move independently.
  for (const kind of ['keep', 'tower'] as const) {
    const [x, y] = frames[kind]
    for (const [u, v, w, , mask] of flags[kind]!) p.clearRect(x + u, y + v, w, mask)
  }
  if (variant === meadow) {
    sheets.set(variant, p.canvas)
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
        const index = meadow[ramp].indexOf(rgb)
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
  swap('poplar', 'leaves')
  for (const kind of ['keep', 'hall', 'smithy', 'cabin'] as const) swap(kind, 'slate')
  p.putImageData(image, 0, 0)
  sheets.set(variant, p.canvas)
  return p.canvas
}
