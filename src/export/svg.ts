import { encode } from 'fast-png'
import { surface } from '../render/pixels'
import { type Scene } from '../render/scene'
import { FPS, LOOP } from '../render/ambient'
import { HEIGHT, WIDTH } from '../world/model'
import { changes, renderFrames, type Job } from './frames'

function image(data: ImageData, attributes = '') {
  // The transparent overlays compress particularly well with unfiltered PNG scanlines.
  const bytes = encode(data, { zlib: { level: 6 } })
  let binary = ''
  for (let i = 0; i < bytes.length; i += 16384) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 16384))
  }
  return `<image width="${WIDTH}" height="${HEIGHT}" ${attributes}href="data:image/png;base64,${btoa(binary)}"/>`
}

/** The permanent layer plus a single visible overlay always give a complete frame.
 * With styles disabled, only the first overlay is visible. No scripts, fonts or external URLs.
 */
export async function svg(scene: Scene, job: Job) {
  const frame = surface(WIDTH, HEIGHT, true)
  const read = () => frame.getImageData(0, 0, WIDTH, HEIGHT)
  scene.draw(frame, null)
  const landscape = read()
  const base = new Uint32Array(landscape.data.buffer)
  const step = (100 / (FPS * LOOP)).toFixed(8)
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH * 2}" height="${HEIGHT * 2}" viewBox="0 0 ${WIDTH} ${HEIGHT}">`,
    '<title>Commit Valley</title><desc>A pixel-art meadow grown from a year of GitHub contributions.</desc>',
    `<style>
      image { image-rendering:pixelated }
      @media (prefers-reduced-motion:no-preference) {
        .frame { animation:show ${LOOP}s steps(1,end) infinite }
      }
      @keyframes show { 0% { visibility:visible } ${step}%,100% { visibility:hidden } }
    </style>`,
    image(landscape),
  ]
  await renderFrames(job, FPS, (i, t) => {
    scene.draw(frame, t)
    const stamp = read()
    changes(new Uint32Array(stamp.data.buffer), base)
    const visible = i === 0 ? 'visible' : 'hidden'
    parts.push(image(stamp, `class="frame" visibility="${visible}" style="animation-delay:${t}s" `))
  })
  parts.push('</svg>')
  return new Blob(parts, { type: 'image/svg+xml' })
}
