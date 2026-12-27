import { capitals, rewards, type Sprite } from '../art/atlas'
import flightUrl from '../art/flight.png'
import rewardsUrl from '../art/rewards.png'
import villageUrl from '../art/meadow.png'
import capitalsUrl from '../art/landmarks.png'

import sakuraVillage from '../art/sakura/village.png'
import sakuraLandmarks from '../art/sakura/landmarks.png'
import sakuraRewards from '../art/sakura/rewards.png'
import sakuraFlight from '../art/sakura/flight.png'
import neonVillage from '../art/neon/village.png'
import neonLandmarks from '../art/neon/landmarks.png'
import neonRewards from '../art/neon/rewards.png'
import neonFlight from '../art/neon/flight.png'
import type { Theme } from '../world/themes'

function sheet(url: string) {
  const image = new Image()
  image.src = url
  return image
}

function artwork(map: string, places: string, trophies: string, dragon: string) {
  return {
    village: sheet(map),
    landmarks: sheet(places),
    rewards: sheet(trophies),
    flight: sheet(dragon),
  }
}

// All three sets appear on the theme switcher. Keep the actual images
// separate so previews, downloads and trophies can coexist safely.
export const sheets = {
  meadow: artwork(villageUrl, capitalsUrl, rewardsUrl, flightUrl),
  sakura: artwork(sakuraVillage, sakuraLandmarks, sakuraRewards, sakuraFlight),
  neon: artwork(neonVillage, neonLandmarks, neonRewards, neonFlight),
}

export function sheetFor(kind: Sprite, theme: Theme = 'meadow') {
  const set = sheets[theme]
  return kind in rewards ? set.rewards : kind in capitals ? set.landmarks : set.village
}

export async function loadArtwork(attempt = 0) {
  await Promise.all(
    Object.values(sheets)
      .flatMap((set) => Object.values(set))
      .map((image) => {
        // Vite can inline a small sheet. Adding a search string to its
        // data URL corrupts it, even if a different sheet failed to load.
        if (attempt > 0 && image.naturalWidth === 0 && !image.src.startsWith('data:')) {
          const source = new URL(image.src)
          source.searchParams.set('retry', String(attempt))
          image.src = source.href
        }
        return image.decode()
      }),
  )
}
