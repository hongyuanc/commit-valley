import { FPS, LOOP } from '../render/ambient'

/** The cover and the final hold meet at the loop seam. Keep the cover
 * outside the chronological stops so every real checkpoint stays seekable. */
export function timeline(length: number) {
  const cover = length === 1 ? 0 : Math.round(1.5 * FPS)
  const journey = Math.min(FPS * (LOOP - 3) - cover, Math.round(1.65 * FPS) * (length - 1))
  const start = (index: number) =>
    length === 1 ? 0 : cover + Math.round((journey * index) / (length - 1))
  const stops = Array.from({ length }, (_, index) => start(index))
  return {
    stops,
    at: (frame: number) => (frame < cover ? length - 1 : stops.findLastIndex((f) => frame >= f)),
  }
}
