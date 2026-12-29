import { themeName, type Theme } from '../world/themes'
import type { Scene } from '../render/scene'
import type { Job } from './frames'
import type { Film, Style } from './film'
import { invitation, type Profile } from './profile'
import { png } from './image'

// Keep every encoder available after the app has loaded, including when
// an imported calendar is reopened with the local server disconnected.
import { gif } from './gif'
import { svg } from './svg'
import { zipSync } from 'fflate'

export const formats = {
  gif: { label: 'GIF', info: 'A 12-second loop with the sky included.', size: '1280 × 720' },
  png: { label: 'PNG', info: 'A crisp still with a transparent background.', size: '1680 × 906' },
  svg: {
    label: 'SVG',
    info: 'Transparent animation. Some viewers show a still.',
    size: '1120 × 604',
  },
}
export type Format = keyof typeof formats
export const choices: Record<Style, Format[]> = {
  world: ['gif', 'png', 'svg'],
  card: ['gif', 'png'],
  evolution: ['gif'],
}
export function details(style: Style, format: Format) {
  if (style === 'world') return formats[format]
  const label = formats[format].label
  if (style === 'card')
    return {
      label,
      size: '1280 × 960',
      info:
        (format === 'gif' ? 'A 12-second loop' : 'A still portrait') +
        ' with your crest, founding date and GitHub activity.',
    }
  return {
    label,
    size: '1280 × 768',
    info: 'See the finished valley first, then replay its growth.',
  }
}

async function encode(scene: Scene, format: Format, job: Job, movie: Film) {
  job.signal.throwIfAborted()
  if (!choices[movie.style].includes(format)) throw new Error('Unsupported image format')
  switch (format) {
    case 'gif':
      return gif(movie, job)
    case 'svg':
      return svg(scene, job)
    case 'png':
      return png(movie, movie.style === 'card' ? 2 : 3)
  }
}

export function embed(
  format: Format,
  style: Style = 'world',
  includeStill = false,
  theme: Theme = 'meadow',
  story?: Profile,
  year?: number,
) {
  const suffix = style === 'world' ? '' : '-' + style
  const stem =
    'commit-valley' + (year ? '-' + year : '') + (theme === 'meadow' ? '' : '-' + theme) + suffix
  const image = stem + '.' + format
  const caption = story
    ? '\n\n' + story.caption + '\n\n[' + invitation + '](' + story.href + ')'
    : ''
  const title = story
    ? story.alt + { world: '', evolution: ' · Growth replay', card: ' · Adventurer card' }[style]
    : {
        world: 'My Commit Valley',
        evolution: 'How my Commit Valley grew',
        card: 'My Commit Valley adventurer card',
      }[style] + (theme === 'meadow' ? '' : ' · ' + themeName[theme])
  if (!includeStill || format === 'png') {
    const picture = '![' + title + '](./' + image + ')'
    return {
      filename: image,
      image,
      still: null,
      markdown: (story?.hosted ? '[' + picture + '](' + story.href + ')' : picture) + caption,
    }
  }
  const base = stem + (format === 'svg' ? '-svg' : '')
  const still = base + '-still.png'
  const picture = [
    '<picture>',
    '  <source media="(prefers-reduced-motion: reduce)" srcset="./' + still + '">',
    '  <img src="./' + image + '" alt="' + title + '">',
    '</picture>',
  ].join('\n')
  const markdown =
    (story?.hosted
      ? '<a href="' + story.href.replaceAll('&', '&amp;') + '">\n' + picture + '\n</a>'
      : picture) + caption
  return { filename: base + '-readme.zip', image, still, markdown }
}

/** An external SVG's media query isn't honored by every image decoder.
 * Let the reader's page choose a still before loading the animation. */
export async function render(
  scene: Scene,
  format: Format,
  job: Job,
  movie: Film,
  includeStill = false,
  story?: Profile,
) {
  const file = await encode(scene, format, job, movie)
  const names = embed(format, movie.style, includeStill, scene.world.theme, story, scene.world.year)
  if (!names.still) return file
  job.signal.throwIfAborted()
  const still = png(movie, 2)
  const [animation, poster] = await Promise.all([file.arrayBuffer(), still.arrayBuffer()])
  job.signal.throwIfAborted()
  const zip = zipSync(
    {
      [names.image]: [new Uint8Array(animation), { level: format === 'svg' ? 5 : 0 }],
      [names.still]: new Uint8Array(poster),
      'embed.md': new TextEncoder().encode(names.markdown + '\n'),
    },
    { level: 0, mtime: new Date(2020, 0, 1) },
  )
  return new Blob([zip], { type: 'application/zip' })
}
