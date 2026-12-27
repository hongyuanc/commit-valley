import { capitals, rewards, type Sprite } from '../art/atlas'
import flightUrl from '../art/flight.png'
import rewardsUrl from '../art/rewards.png'
import villageUrl from '../art/meadow.png'
import capitalsUrl from '../art/landmarks.png'

function sheet(url: string) {
  const image = new Image()
  image.src = url
  return image
}

export const flight = sheet(flightUrl)
export const atlas = sheet(villageUrl)
const landmarks = sheet(capitalsUrl)
const unlocks = sheet(rewardsUrl)

export function sheetFor(kind: Sprite) {
  return kind in rewards ? unlocks : kind in capitals ? landmarks : atlas
}

export async function loadArtwork(attempt = 0) {
  await Promise.all(
    [atlas, landmarks, unlocks, flight].map((image) => {
      if (attempt > 0) {
        const source = new URL(image.src)
        source.searchParams.set('retry', String(attempt))
        image.src = source.href
      }
      return image.decode()
    }),
  )
}
