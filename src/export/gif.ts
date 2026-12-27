import { GIFEncoder, quantize, applyPalette, type Palette } from 'gifenc'
import skyUrl from '../art/morning.png'
import { type Scene } from '../render/scene'
import { surface } from '../render/pixels'
import { FPS } from '../render/ambient'
import { HEIGHT, WIDTH } from '../world/model'
import { expand, delay, renderFrames, type Job } from './frames'

/** Share one global palette and preserve the last image between delta frames. */
export async function gif(scene: Scene, job: Job) {
  const sky = new Image()
  sky.src = skyUrl
  await sky.decode()
  const w = 640,
    h = 360
  const frame = surface(w, h, true)
  const world = surface()
  const encoder = GIFEncoder()
  let palette: Palette
  let previous: Uint8Array | undefined

  await renderFrames(job, FPS, (i, t) => {
    scene.draw(world, t)
    frame.drawImage(sky, 0, 0, w, h)
    frame.drawImage(world.canvas, (w - WIDTH) / 2, (h - HEIGHT) / 2)
    const { data } = frame.getImageData(0, 0, w, h)
    if (!i) palette = quantize(data, 255)
    const current = applyPalette(data, palette)
    const skip = palette.length
    encoder.writeFrame(expand(current, previous, w, skip), w * 2, h * 2, {
      palette: i ? undefined : [...palette, [0, 0, 0]],
      transparent: i > 0,
      transparentIndex: skip,
      dispose: 1,
      delay: delay(i, FPS),
      repeat: 0,
    })
    previous = current
  })
  encoder.finish()
  return new Blob([encoder.bytes()], { type: 'image/gif' })
}
