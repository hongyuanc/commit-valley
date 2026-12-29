import type { Biome } from '../world/biomes'
import { themeName, type Theme } from '../world/themes'
import type { Style } from './film'

export const publicHost = 'commit-valley.vercel.app'
export type LiveFormat = 'gif' | 'png'
export type LiveFPS = 12 | 6

// A README can outlive the current counts, buildings, name and achievements.
// Only put permanent public choices in the snippet.
export function liveEmbed(
  origin: string,
  login: string,
  theme: Theme,
  style: Style,
  format: LiveFormat,
  still: boolean,
  fps: LiveFPS = 12,
  biome?: Biome,
  year?: number,
) {
  const path = (format: LiveFormat) => {
    const params = new URLSearchParams({ username: login, theme, style, format })
    if (biome) params.set('biome', biome)
    if (year) params.set('year', String(year))
    // Existing links use the full frame rate. Only the smaller GIF needs a parameter.
    if (format === 'gif' && fps === 6) params.set('fps', '6')
    return '/api/valley?' + params
  }
  const target = new URLSearchParams({ user: login, theme })
  if (biome) target.set('biome', biome)
  // The app opens on this year's island. README visitors should land
  // on the same timeline as the image they clicked.
  target.set('year', year ? String(year) : 'rolling')
  const visit = origin + '/?' + target
  const image = origin + path(format)
  const alt =
    `@${login}’s GitHub contributions in Commit Valley · ${themeName[theme]}` +
    (year ? ' · ' + year : '')
  const html = (url: string) => url.replaceAll('&', '&amp;')
  const markdown =
    format === 'gif' && still
      ? [
          `<a href="${html(visit)}">`,
          '  <picture>',
          `    <source media="(prefers-reduced-motion: reduce)" srcset="${html(origin + path('png'))}">`,
          `    <img src="${html(image)}" alt="${alt}">`,
          '  </picture>',
          '</a>',
        ].join('\n')
      : `[![${alt}](${image})](${visit})`
  return { path: path(format), alt, markdown }
}
