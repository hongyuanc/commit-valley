import { themeName, type Theme } from '../world/themes'
import type { Style } from './film'

export type LiveFormat = 'gif' | 'png'

// A README can outlive the current counts, buildings, name and achievements.
// Only put permanent public choices in the snippet.
export function liveEmbed(
  origin: string,
  login: string,
  theme: Theme,
  style: Style,
  format: LiveFormat,
  still: boolean,
) {
  const path = (format: LiveFormat) =>
    '/api/valley?' + new URLSearchParams({ username: login, theme, style, format })
  const visit = origin + '/?' + new URLSearchParams({ user: login, theme })
  const image = origin + path(format)
  const alt = `@${login}’s GitHub contributions in Commit Valley · ${themeName[theme]}`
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
