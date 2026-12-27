import { FPS, LOOP } from '../render/ambient'

/** Nine seconds for the journey and a full three seconds living at home.
 * Very short records play at a gentler pace and settle sooner. */
export function timeline(length: number) {
  const journey = Math.min(FPS * (LOOP - 3), Math.round(1.65 * FPS) * (length - 1))
  const start = (index: number) => (length === 1 ? 0 : Math.round((journey * index) / (length - 1)))
  const stops = Array.from({ length }, (_, index) => start(index))
  return {
    stops,
    at: (frame: number) =>
      Math.max(
        0,
        stops.findLastIndex((f) => frame >= f),
      ),
  }
}
