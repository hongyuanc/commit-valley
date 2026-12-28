import { box, type Pen } from './pixels'

// A gable faces down-left. At every column the ridge and courses travel
// two pixels right for each pixel up, all the way to the rear wall.
export function gable(
  p: Pen,
  x: number,
  peak: number,
  half: number,
  pitch: number,
  run: number,
  roof: string[],
  plaster: string,
  sun: number,
) {
  const rake = (u: number) => peak + Math.round((pitch * Math.abs(u)) / half) + Math.floor(u / 2)
  for (let u = -half; u <= half; u++) {
    const y = rake(u)
    box(p, x + u, y, 1, peak + pitch + Math.floor(u / 2) - y + 2, plaster)
  }
  for (let u = 0; u <= half + run; u++) {
    const ridge = peak - Math.floor(u / 2)
    const start = Math.round((Math.max(0, u - run) * (pitch + half)) / half)
    const end = Math.round((Math.min(u, half) * (pitch + half)) / half)
    for (let j = start; j <= end + 2; j++) {
      const row = Math.floor(j / 4)
      const seam = (u - row * 3) % 6 === 0
      const tone = (sun === 1 ? 4 : 3) - Number(j % 4 === 0 || seam) - Number(j > pitch + half - 4)
      const shade =
        j === start || j === end + 2 ? 0 : j === end + 1 ? 1 : j === 1 ? 5 : j === 2 ? 4 : tone
      box(p, x + u, ridge + j, 1, 1, roof[shade])
    }
  }
  for (let u = -half; u <= half; u++) {
    const y = rake(u)
    box(p, x + u, y - 1, 1, 5, roof[0])
    box(p, x + u, y, 1, 2, roof[u * sun >= 0 ? 4 : 2])
    box(p, x + u, y, 1, 1, roof[u * sun >= 0 ? 5 : 3])
  }
}
