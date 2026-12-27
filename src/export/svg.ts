import { themeName } from '../world/themes'
import { surface } from '../render/pixels'
import type { Scene } from '../render/scene'
import { FPS, LOOP } from '../render/ambient'
import { HEIGHT, WIDTH } from '../world/model'
import { renderFrames, type Job } from './frames'
import { steps, path, trace, type Paths } from './paths'

const still = (layer: Paths) => Array.from(layer, ([color, d]) => path(color, d)).join('')

/** Each moving color has one SVG path. Its d attribute is the fallback picture
 * for readers that do not support native SVG animation. All geometry is local.
 */
export async function svg(scene: Scene, job: Job) {
  const frame = surface(WIDTH, HEIGHT, true)
  const read = () => trace(frame.getImageData(0, 0, WIDTH, HEIGHT))
  scene.draw(frame, 0, 'landscape')
  const landscape = still(read())
  const timeline = new Map<number, string[]>()
  let first = ''
  await renderFrames(job, FPS, (i, t) => {
    scene.draw(frame, t, 'motion')
    const layer = read()
    if (i === 0) first = still(layer)
    for (const [color, d] of layer) {
      let frames = timeline.get(color)
      if (!frames) {
        frames = new Array(FPS * LOOP).fill('M0 0')
        timeline.set(color, frames)
      }
      frames[i] = d
    }
  })
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH * 2}" height="${HEIGHT * 2}" viewBox="0 0 ${WIDTH} ${HEIGHT}">`,
    `<title>Commit Valley · ${themeName[scene.world.theme]}</title><desc>A pixel-art world grown from a recorded contribution calendar.</desc>`,
    '<style>@media (prefers-reduced-motion: reduce){.motion{display:none}.rest{display:inline}}</style>',
    '<g transform="translate(0 .5)" fill="none" shape-rendering="crispEdges">',
    landscape,
    '<g class="rest" display="none">',
    first,
    '</g><g class="motion">',
  ]
  for (const [color, frames] of timeline) {
    parts.push(path(color, frames[0], steps(frames, FPS)))
  }
  parts.push('</g></g></svg>')
  return new Blob(parts, { type: 'image/svg+xml' })
}
