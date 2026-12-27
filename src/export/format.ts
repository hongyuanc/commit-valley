import type { Scene } from '../render/scene'
import type { Job } from './frames'
import type { Film, Style } from './film'
import { png } from './image'

export const formats = {
  gif: { label: 'GIF', info: 'A 12-second loop with a morning sky.', size: '1280 × 720' },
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
        ' with your crest, statistics and next goal.',
    }
  return { label, size: '1280 × 768', info: 'A 12-second journey through your recorded history.' }
}

export async function render(scene: Scene, format: Format, job: Job, movie?: Film) {
  job.signal.throwIfAborted()
  if (movie && !choices[movie.style].includes(format)) throw new Error('Unsupported image format')
  switch (format) {
    case 'gif': {
      const source = movie ?? (await (await import('./film')).film(scene, 'world', ''))
      return (await import('./gif')).gif(source, job)
    }
    case 'svg':
      return (await import('./svg')).svg(scene, job)
    case 'png':
      return png(scene, movie)
  }
}

export function embed(format: Format, style: Style = 'world') {
  const suffix = style === 'world' ? '' : '-' + style
  const filename = 'commit-valley' + suffix + '.' + format
  const title = {
    world: 'My Commit Valley',
    evolution: 'How my Commit Valley grew',
    card: 'My Commit Valley adventurer card',
  }[style]
  return { filename, markdown: '![' + title + '](./' + filename + ')' }
}
