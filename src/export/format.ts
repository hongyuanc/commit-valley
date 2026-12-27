import type { Scene } from '../render/scene'
import type { Job } from './frames'
import { png } from './image'

export const formats = {
  gif: {
    label: 'GIF',
    info: 'A 12-second loop with a sky background. Best for animated GitHub READMEs.',
    size: '1280 × 720',
  },
  png: {
    label: 'PNG',
    info: 'A crisp still with a transparent background. Share it anywhere.',
    size: '1680 × 906',
  },
  svg: {
    label: 'SVG',
    info: 'A transparent animation. GitHub and some viewers may show a still.',
    size: '1120 × 604',
  },
}
export type Format = keyof typeof formats

export async function render(scene: Scene, format: Format, job: Job) {
  switch (format) {
    case 'gif':
      return (await import('./gif')).gif(scene, job)
    case 'svg':
      return (await import('./svg')).svg(scene, job)
    case 'png':
      return png(scene)
  }
}

export function embed(format: Format) {
  const filename = 'commit-valley.' + format
  return { filename, markdown: '![My Commit Valley](./' + filename + ')' }
}
