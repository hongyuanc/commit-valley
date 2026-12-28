import { dusk, type Light } from './light'
import meadow from '../art/morning.png'
import meadowPhone from '../art/phone.png'
import sakura from '../art/sakura/sky.png'
import sakuraPhone from '../art/sakura/phone.png'
import neon from '../art/neon/sky.png'
import neonPhone from '../art/neon/phone.png'
import { themes, type Theme } from '../world/themes'
import { picture } from './picture'

const skies = {
  meadow: { sky: picture(meadow), phone: picture(meadowPhone) },
  sakura: { sky: picture(sakura), phone: picture(sakuraPhone) },
  neon: { sky: picture(neon), phone: picture(neonPhone) },
}

const painted = new Map<string, HTMLCanvasElement>()
export async function skyFor(
  theme: Theme,
  shape: 'sky' | 'phone' = 'sky',
  light: Light = 'morning',
  right = false,
) {
  const source = await skies[theme][shape].load()
  const style = typeof document === 'undefined' ? undefined : document.documentElement.style
  style?.setProperty('--' + theme + '-' + shape, 'url("' + source.src + '")')
  if (light === 'morning') return source
  const key = theme + '-' + shape + '-' + light + (right ? '-right' : '')
  const cached = painted.get(key)
  if (cached) return cached
  const sky = dusk(source, theme, light, right)
  painted.set(key, sky)
  style?.setProperty('--' + key, 'url("' + sky.toDataURL() + '")')
  return sky
}

// A missing backdrop must never block a village or its transparent cutout.
// The export preview can retry skyFor independently.
export function prepareSkies() {
  return Promise.allSettled(themes.flatMap((theme) => [skyFor(theme), skyFor(theme, 'phone')]))
}
