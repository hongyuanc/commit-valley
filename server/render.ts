import type { Calendar } from '../src/data/calendar'
import type { Biome } from '../src/world/biomes'
import type { Theme } from '../src/world/themes'
import { generate } from '../src/world/generate'
import { loadArtwork } from '../src/render/artwork'
import { makeScene } from '../src/render/scene'
import { film, type Style } from '../src/export/film'
import { gif } from '../src/export/gif'
import type { LiveFPS } from '../src/export/live'
import { png } from '../src/export/image'

export async function render(
  calendar: Calendar & { year?: number },
  theme: Theme,
  style: Style,
  format: 'png' | 'gif',
  onFrame: (bytes: Uint8Array) => void,
  fps: LiveFPS = 12,
  biome?: Biome,
) {
  await loadArtwork()
  const scene = makeScene(generate({ ...calendar, personal: { biome } }, calendar.days, theme))
  const owner = '@' + calendar.login + (calendar.year ? ' · ' + calendar.year : '')
  const movie = await film(scene, style, owner, { live: format })
  if (format === 'png') return png(movie, 2)
  // Use every pose by default. The compact GIF samples every other pose at half the rate.
  const stride = fps === 6 ? 2 : 1
  return gif(movie, { signal: AbortSignal.timeout(20_000), progress: () => {} }, stride, onFrame)
}
