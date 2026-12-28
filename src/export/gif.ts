import { GIFEncoder, quantize, applyPalette } from 'gifenc'
import { surface } from '../render/pixels'
import { FPS } from '../render/ambient'
import { expand, delay, renderFrames, type Job } from './frames'
import type { Film } from './film'

/** One palette for the whole journey. A campsite alone is a poor sample
 * of the colors in the final harbor, roofs, water and dragon. */
export async function gif(
  movie: Film,
  job: Job,
  stride: 1 | 2 = 1,
  onFrame?: (bytes: Uint8Array) => void,
) {
  const {
    width: w,
    height: h,
    track: { stops },
  } = movie
  const frame = surface(w, h, true)
  const encoder = GIFEncoder()
  let previous: Uint8Array | undefined
  function pixels(i: number) {
    movie.draw(frame, i)
    return frame.getImageData(0, 0, w, h).data
  }
  const indices = [...new Set([0, stops[0], stops[Math.floor(stops.length / 2)]])]
  const sample = new Uint8ClampedArray(indices.length * 4 * w * h)
  for (const [i, index] of indices.entries()) {
    job.signal.throwIfAborted()
    sample.set(pixels(index), i * 4 * w * h)
  }
  const palette = quantize(sample, 255)
  const skip = palette.length
  const rate = FPS / stride
  await renderFrames(job, rate, (i) => {
    const current = applyPalette(pixels(i * stride), palette)
    encoder.writeFrame(expand(current, previous, w, skip), w * 2, h * 2, {
      palette: i ? undefined : [...palette, [0, 0, 0]],
      transparent: i > 0,
      transparentIndex: skip,
      dispose: 1,
      delay: delay(i, rate),
      repeat: 0,
    })
    onFrame?.(encoder.bytesView())
    previous = current
  })
  encoder.finish()
  return new Blob([encoder.bytes()], { type: 'image/gif' })
}
