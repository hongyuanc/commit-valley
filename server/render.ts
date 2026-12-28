import type { Calendar } from '../src/data/calendar'
import type { Theme } from '../src/world/themes'
import { generate } from '../src/world/generate'
import { loadArtwork } from '../src/render/artwork'
import { makeScene } from '../src/render/scene'
import { film, type Style } from '../src/export/film'
import { gif } from '../src/export/gif'
import { png } from '../src/export/image'

export async function render(
  calendar: Calendar,
  theme: Theme,
  style: Style,
  format: 'png' | 'gif',
  onFrame: (bytes: Uint8Array) => void,
) {
  await loadArtwork()
  const scene = makeScene(generate(calendar, calendar.days, theme))
  const movie = await film(scene, style, '@' + calendar.login)
  if (format === 'png') return png(movie, 2)
  // Sample every other frame to keep the full 12-second loop small for README proxies.
  return gif(movie, { signal: AbortSignal.timeout(20_000), progress: () => {} }, 2, onFrame)
}
