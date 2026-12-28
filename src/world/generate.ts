import { wonders } from './wonders'
import { personalize, type Personal } from './personal'
import type { Theme } from './themes'
import { chapters, stats, type Calendar, type Day } from '../data/calendar'
import { farms } from './crops'
import { frontier, homestead } from './frontier'
import { islets } from './islets'
import { identity } from './identity'
import type { World } from './model'
import { progression } from './progression'
import { hash, random } from './random'
import { roads } from './roads'
import { terrain } from './terrain'
import { regionFor } from './regions'
import { settlement } from './settlement'
import { settle } from './village'
import { populate } from './woodland'

import { VERSION } from './version'
export { VERSION }
// Preserve each resident's original name, heraldry and local seed.
const GEOGRAPHY = 2

/** Days belong to the current season. The record already includes those
 * dates and can span multiple years with gaps. Both inputs are immutable. */
export function generate(
  { login, days, personal }: Calendar & { personal?: Personal },
  history: Day[] = days,
  theme: Theme = 'meadow',
): World {
  const region = hash(['meadow', GEOGRAPHY, login.toLowerCase()].join(':'))
  const fingerprint = (d: Day) => d.date + '=' + d.count
  const seed = hash(
    [VERSION, region, ...history.map(fingerprint), 'year', ...days.map(fingerprint)].join('/'),
  )
  const progress = progression(history)
  const {
    earned,
    stage: { level },
  } = progress
  const season = stats(days)
  const periods = chapters(days)
  const home = regionFor(region)
  const plan = settlement(history, progress)
  const land =
    level <= 3
      ? frontier(region, progress, plan?.kind ?? home)
      : terrain(region, random(region + 516).int(0, 160), plan?.kind ?? home)
  for (const bridge of land.crossings) {
    bridge.surface = earned.stone ? 'stone' : earned.bridge ? 'timber' : 'rock'
  }
  const outposts = islets(land, progress, region)
  land.landings = outposts.map((p) => p.landing)
  const buildings =
    level <= 2 ? homestead(land, progress, periods) : settle(land, progress, periods, region)
  const grid = roads(buildings)
  const fields = buildings.fields ?? farms(land, grid, buildings.props, progress, region)
  const world = populate(
    {
      version: VERSION,
      wonders: wonders(history),
      theme,
      login: login.toLowerCase(),
      stats: season,
      history,
      periods,
      progress,
      region,
      settlement: plan,
      identity: identity(region, home),
      land,
      seed,
      mirrored: random(region).next() < 0.5,
      fields,
      outposts,
      sites: buildings.sites,
      props: buildings.props,
      paths: buildings.paths,
    },
    grid,
  )
  return personalize(world, personal)
}
