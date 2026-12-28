import { flyby, flightFrames } from './flyby'
import { FPS } from './ambient'
import type { Orbit } from '../world/discovery'
import type { Mooring } from '../world/islets'
import type { Theme } from '../world/themes'
import { sheets } from './artwork'
import { box, line, surface, type Pen } from './pixels'

const wing = [0, 0, 1, 2, 3, 3, 2, 1]

const elders = new Map<Theme, HTMLCanvasElement>()

/** At twice the size, refine diagonal contours one native pixel at a
 * time (Scale2x). Keep the original palette, eyes and single-pixel spines.
 * Read each pose in isolation so the neighboring tail never bleeds in. */
function elderSheet(theme: Theme) {
  const cached = elders.get(theme)
  if (cached) return cached
  const source = surface(136, 37)
  source.drawImage(sheets[theme].flight, 0, 0)
  const pixels = new Uint32Array(source.getImageData(0, 0, 136, 37).data.buffer)
  const p = surface(272, 74)
  const image = p.createImageData(272, 74)
  const dst = new Uint32Array(image.data.buffer)
  for (let i = 0; i < pixels.length; i++) {
    const x = i % 136
    const j = Math.floor(i / 136) * 544 + x * 2
    const up = pixels[i - 136] ?? 0,
      down = pixels[i + 136] ?? 0
    const left = x % 34 ? pixels[i - 1] : 0,
      right = x % 34 === 33 ? 0 : pixels[i + 1]
    const corner = up !== down && left !== right
    dst[j] = corner && up === left ? up : pixels[i]
    dst[j + 1] = corner && up === right ? up : pixels[i]
    dst[j + 272] = corner && down === left ? down : pixels[i]
    dst[j + 273] = corner && down === right ? down : pixels[i]
  }
  p.putImageData(image, 0, 0)
  // The head is fixed through all four beats. Pick out eyes and horn
  // ridges in the finer grid, with a forked gold antler on the jade crest.
  for (let x = 0; x < 272; x += 68) {
    if (theme === 'sakura') {
      box(p, x + 11, 30, 4, 4, '#352239')
      box(p, x + 11, 31, 3, 2, '#ffc443')
      box(p, x + 11, 30, 1, 2, '#ffffde')
      line(p, [x + 13, 24], [x + 20, 28], '#fff6a0')
      line(p, [x + 18, 24], [x + 26, 13], '#54283c')
      line(p, [x + 19, 24], [x + 27, 13], '#ffb239')
      line(p, [x + 20, 24], [x + 28, 13], '#fff4a0')
      line(p, [x + 24, 18], [x + 31, 16], '#ffc956')
      line(p, [x + 21, 21], [x + 20, 15], '#ffdf7b')
      line(p, [x + 7, 36], [x + 12, 35], '#71f5bd')
    } else if (theme === 'meadow') {
      box(p, x + 10, 28, 4, 4, '#561833')
      box(p, x + 10, 29, 2, 2, '#ffe961')
      box(p, x + 10, 28, 1, 2, '#fff9cc')
      line(p, [x + 11, 26], [x + 16, 28], '#ffcb66')
      line(p, [x + 17, 25], [x + 19, 18], '#fff2a5')
    } else {
      line(p, [x + 8, 36], [x + 14, 32], '#faffff')
      line(p, [x + 16, 31], [x + 23, 32], '#7fefff')
      box(p, x + 28, 33, 4, 2, '#e7ffff')
    }
  }
  elders.set(theme, p.canvas)
  return p.canvas
}

/** Two depth passes for one orbit. All four poses share a fixed shoulder
 * and nose so the animal can glide between wingbeats without drifting. */
export function dragon(
  p: Pen,
  orbit: Orbit,
  t: number,
  behind: boolean,
  theme: Theme,
  age = 0,
  dock?: Mooring | null,
) {
  const { x, y, behind: far, scale } = flyby(orbit, t, age, dock)
  if (far !== behind) return
  const travel = far ? 1 : -1
  if (age > 0 && age < flightFrames) {
    const [rim, core] =
      theme === 'neon'
        ? ['#fa68de', '#99ffff']
        : theme === 'sakura'
          ? ['#f85c96', '#fff7cc']
          : ['#ff8a27', '#fffba5']
    // Sample past positions, not past renders. Scrubbing and GIF palette
    // sampling can request these frames in any order.
    for (let i = 1; i <= 56; i++) {
      const lag = i / 10
      if (lag > age || lag > flightFrames - age) break
      const a = flyby(orbit, t - lag / FPS, age - lag, dock)
      if (a.behind !== behind) break
      const size = behind ? 1 : i < 20 ? 3 : i < 40 ? 2 : 1
      const dy = Math.sin(i * 0.49 + age) * i * 0.37
      const cx = a.x + travel * Math.cos(i) * i * 0.19
      box(p, cx, a.y + dy, size + 1, size, rim)
      box(p, cx, a.y + dy - 1, size, 1, core)
      if (i % 9 === 0 && !behind) {
        box(p, cx - 3, a.y - dy, 7, 1, core)
        box(p, cx, a.y - dy - 3, 1, 7, core)
      }
    }
  }
  if (orbit.scale === 2 && (age <= 0 || age >= flightFrames)) {
    // Little bursts of starlight follow the tail through the turn.
    for (let i = 0; i < 9; i++) {
      const f = (t + i * 0.37) % 1
      const u = x - travel * (27 + f * 19)
      const v = y + Math.sin(i * 7 + t * Math.PI) * 9 + f * 8
      const light = theme === 'neon' ? '#8dffff' : '#fff6b0'
      if (i % 3 === 0 && f < 0.55) {
        box(p, u - 2, v, 5, 1, light)
        box(p, u, v - 2, 1, 5, light)
      }
      box(p, u, v, 1, 1, f < 0.5 ? '#ffffff' : light)
    }
  }
  p.save()
  p.translate(x, y)
  p.scale(-travel * scale, scale)
  const frame = wing[Math.floor(t * 12) % wing.length]
  if (orbit.scale === 2 && scale === 2)
    p.drawImage(elderSheet(theme), frame * 68, 0, 68, 74, -17, -19, 34, 37)
  else p.drawImage(sheets[theme].flight, frame * 34, 0, 34, 37, -17, -19, 34, 37)
  for (let i = 0; i < 3; i++) {
    const f = (t * 2 + i / 3) % 1
    const a = 15 + 12 * f
    const b = Math.sin(i + t * Math.PI) * 3 + f * 6
    if (f < 0.8)
      box(
        p,
        a,
        b,
        f < 0.3 ? 2 : 1,
        1,
        theme === 'neon'
          ? i === 0
            ? '#89faff'
            : '#ff66c9'
          : theme === 'sakura'
            ? i === 0
              ? '#ffebad'
              : '#ff8994'
            : i === 0
              ? '#fff4a6'
              : '#ffab3f',
      )
  }
  p.restore()
}
