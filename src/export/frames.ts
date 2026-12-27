import { LOOP } from '../render/ambient'

export type Job = { signal: AbortSignal; progress: (percent: number) => void }

/** Stream one frame at a time. Yield regularly so a large render can be cancelled. */
export async function renderFrames(
  job: Job,
  rate: number,
  draw: (index: number, time: number) => void,
) {
  const length = LOOP * rate
  let last = performance.now()
  for (let i = 0; i < length; i++) {
    job.signal.throwIfAborted()
    draw(i, i / rate)
    if (performance.now() - last > 25) {
      job.progress(Math.round((100 * (i + 1)) / length))
      await new Promise<void>((resolve) => setTimeout(resolve, 0))
      last = performance.now()
    }
  }
}

/** GIF delays are hundredths of a second. Carry rounding error forward. */
export function delay(index: number, fps: number) {
  const stamp = (n: number) => Math.round((100 * n) / fps)
  return (stamp(index + 1) - stamp(index)) * 10
}

/** Nearest-neighbor 2x enlargement, leaving unchanged pixels transparent over the previous frame. */
export function expand(
  current: Uint8Array,
  previous: Uint8Array | undefined,
  width: number,
  skip: number,
) {
  const result = new Uint8Array(current.length * 4).fill(skip)
  for (let i = 0; i < current.length; i++) {
    const v = current[i]
    if (previous && previous[i] === v) continue
    const row = Math.floor(i / width)
    const offset = (row * width + i) * 2
    result[offset] =
      result[offset + 1] =
      result[offset + width * 2] =
      result[offset + width * 2 + 1] =
        v
  }
  return result
}

export function changes(frame: Uint32Array, base: Uint32Array) {
  for (let i = 0; i < frame.length; i++) {
    if (frame[i] === base[i]) frame[i] = 0
  }
}
