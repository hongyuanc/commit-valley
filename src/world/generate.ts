import { chapters, stats, type Calendar } from '../data/calendar'
import { identity } from './identity'
import { farms } from './crops'
import type { World } from './model'
import { hash, random } from './random'
import { roads } from './roads'
import { terrain } from './terrain'
import { settle } from './village'
import { populate } from './woodland'

export const VERSION = 2
const theme = 'meadow'

/** The handle owns the geography. Calendar changes grow the settlement around it. */
export function generate({ login, days }: Calendar): World {
  const region = hash([theme, VERSION, login.toLowerCase()].join(':'))
  const seed = hash([region, ...days.map((d) => d.date + '=' + d.count)].join('/'))
  const year = stats(days)
  const land = terrain(region, year.quiet)
  const village = settle(land, year, chapters(days), region)
  const grid = roads(village)
  const fields = farms(land, grid, village.props, year, region)
  return populate(
    {
      version: VERSION,
      theme,
      login: login.toLowerCase(),
      stats: year,
      mirrored: random(region).next() < 0.5,
      seed,
      region,
      identity: identity(region, land.kind),
      land,
      fields,
      ...village,
    },
    grid,
  )
}
