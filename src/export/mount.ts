import type { Theme } from '../world/themes'
import { box, type Pen } from '../render/pixels'

/** The same trim appears on the statistics card and the Evolution timeline. */
export const mounts = {
  meadow: {
    deep: '#173444',
    panel: '#235453',
    light: '#fff7d4',
    accent: '#fbca5c',
    shadow: '#b05d2b',
    half: '#ef9032',
    off: '#5c8782',
    caption: '#e4f5d8',
    ink: '#203543',
    paper: '#fff3ce',
    label: '#455653',
    divider: '#e6cd91',
    line: '#fffced',
    track: '#a58057',
    fill: '#34745f',
    glint: '#76bf64',
    counter: '#235453',
  },
  sakura: {
    deep: '#431f37',
    panel: '#782f4a',
    light: '#ffefdb',
    accent: '#ffce85',
    shadow: '#bd594e',
    half: '#fc8189',
    off: '#ac626d',
    caption: '#ffdfc9',
    ink: '#48223b',
    paper: '#fff2dd',
    label: '#704052',
    divider: '#edb6a2',
    line: '#fffdf5',
    track: '#c99181',
    fill: '#b43f60',
    glint: '#ff858c',
    counter: '#792943',
  },
  neon: {
    deep: '#100f29',
    panel: '#282247',
    light: '#edfcff',
    accent: '#50f7f9',
    shadow: '#356bc6',
    half: '#24b3e9',
    off: '#655899',
    caption: '#e5dffa',
    ink: '#fff3ff',
    paper: '#251e42',
    label: '#d6cdfd',
    divider: '#594978',
    line: '#3b3360',
    track: '#514370',
    fill: '#d8369a',
    glint: '#ff8ee3',
    counter: '#6df5ff',
  },
}

export function jewel(p: Pen, theme: Theme, x: number, y: number, on = true) {
  const { deep, accent, off, light, half } = mounts[theme]
  const top = on ? accent : off
  const base = on ? half : off
  if (theme === 'neon') {
    // Diagonally cut status lights.
    for (let i = -4; i <= 4; i++) {
      const start = x - 4 - Math.round(i / 3)
      box(p, start, y + i, 9, 1, deep)
      if (Math.abs(i) < 4) box(p, start + 1, y + i, 7, 1, i > 0 ? base : top)
    }
  } else if (theme === 'sakura') {
    // Five petals with a single lit center.
    for (const [i, j] of [
      [0, -3],
      [3, -1],
      [-3, -1],
      [2, 2],
      [-2, 2],
    ]) {
      box(p, x + i - 1, y + j - 2, 3, 5, deep)
      box(p, x + i - 2, y + j - 1, 5, 3, deep)
    }
    for (const [i, j] of [
      [0, -3],
      [3, -1],
      [-3, -1],
      [2, 2],
      [-2, 2],
    ]) {
      const color = j > 0 ? base : top
      box(p, x + i - 1, y + j - 1, 3, 3, color)
    }
    box(p, x - 1, y - 1, 3, 3, base)
  } else {
    for (let i = -4; i <= 4; i++) {
      const r = 4 - Math.abs(i)
      box(p, x - r, y + i, 2 * r + 1, 1, deep)
      if (r) box(p, x - r + 1, y + i, 2 * r - 1, 1, i > 0 ? base : top)
    }
  }
  if (on) box(p, x - 1, theme === 'sakura' ? y - 1 : y - 2, 2, 2, light)
}

export function rule(p: Pen, theme: Theme, y: number) {
  const { deep, shadow, accent } = mounts[theme]
  box(p, 6, y, 628, 5, deep)
  box(p, 6, y + 1, 628, 3, shadow)
  box(p, 6, y + 1, 628, 2, accent)
  if (theme === 'neon') {
    for (const edge of [20, 580]) {
      for (let i = 0; i < 5; i++) {
        box(p, edge + 8 * i, y + 1, 4, 3, deep)
        box(p, edge + 8 * i + 1, y + 1, 2, 2, '#fd6ebb')
      }
    }
  }
}

export function binding(p: Pen, theme: Theme) {
  const w = 640,
    h = 480
  const { deep, shadow, accent, light } = mounts[theme]
  const band =
    theme === 'neon'
      ? [deep, deep, shadow, accent, deep, shadow, deep]
      : [deep, deep, shadow, accent, light, shadow, deep]
  for (let i = 0; i < 4; i++) {
    p.save()
    p.translate(i % 2 ? w : 0, i >= 2 ? h : 0)
    p.scale(i % 2 ? -1 : 1, i >= 2 ? -1 : 1)
    for (const [j, c] of band.entries()) {
      box(p, j, j, 1, h / 2, c)
      box(p, j, j, w / 2, 1, c)
    }
    if (theme === 'neon') {
      for (let j = 0; j < 17; j++) box(p, 0, j, 17 - j, 1, deep)
      for (let j = 0; j < 8; j++) box(p, 3 + j, 10 - j, 2, 2, '#ff65bb')
      box(p, 16, 3, 20, 1, '#ff65bb')
      box(p, 3, 16, 1, 20, '#ff65bb')
    } else {
      box(p, 2, 2, 11, 11, deep)
      box(p, 3, 3, 9, 9, shadow)
      box(p, 3, 3, 9, 2, light)
      box(p, 3, 3, 2, 9, accent)
      jewel(p, theme, 8, 8)
      box(p, 13, 6, 5, 3, deep)
      box(p, 6, 13, 3, 5, deep)
    }
    p.restore()
  }
}
