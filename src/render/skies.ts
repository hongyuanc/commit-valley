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

export async function skyFor(theme: Theme, shape: 'sky' | 'phone' = 'sky') {
  const source = await skies[theme][shape].load()
  const style = document.documentElement.style
  style.setProperty('--' + theme + '-' + shape, 'url("' + source.src + '")')
  return source
}

// A missing backdrop must never block a village or its transparent cutout.
// The export preview can retry skyFor independently.
export function prepareSkies() {
  return Promise.allSettled(themes.flatMap((theme) => [skyFor(theme), skyFor(theme, 'phone')]))
}
