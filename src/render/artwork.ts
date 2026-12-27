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
import { picture } from './picture'

const pages: ReturnType<typeof picture>[] = []
function sheet(url: string) {
  const page = picture(url)
  pages.push(page)
  return page.image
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

export async function loadArtwork() {
  await Promise.all(pages.map((page) => page.load()))
}
