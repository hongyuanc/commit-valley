import { biomes } from './biomes'
import { wonders } from './wonders'
import { personalize, type Personal } from './personal'
import type { Theme } from './themes'
import { chapters, stats, type Calendar, type Day } from '../data/calendar'
import { frontier, homestead } from './frontier'
import { islets } from './islets'
import { identity } from './identity'
import type { World } from './model'
import { progression } from './progression'
import { hash, random } from './random'
import { roads } from './roads'
import { alpineBank, terrain, villageBank } from './terrain'
import { regionFor } from './regions'
import { settlement } from './settlement'
import { settle } from './village'
import { populate } from './woodland'

import { VERSION } from './version'
export { VERSION }
// Preserve each resident's original name, heraldry and local seed.
const GEOGRAPHY = 2

export function regionSeed(login: string, year?: number) {
  // A dated island keeps its terrain as new dates arrive. Undated
  // rolling and combined worlds retain the original handle seed.
  const homeSeed = ['meadow', GEOGRAPHY, login.toLowerCase()].join(':')
  return hash(year === undefined ? homeSeed : homeSeed + ':island:' + year)
}

/** Days belong to the current season. The record already includes those
 * dates and can span multiple years with gaps. Both inputs are immutable. */
export function generate(
  { login, days, personal, year }: Calendar & { personal?: Personal; year?: number },
  history: Day[] = days,
  theme: Theme = 'meadow',
): World {
  const region = regionSeed(login, year)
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
    level <= 2
      ? frontier(region, progress)
      : terrain(region, random(region + 516).int(0, 160), plan?.kind ?? home)
  for (const bridge of land.crossings) {
    bridge.surface = earned.stone ? 'stone' : earned.bridge ? 'timber' : 'rock'
  }
  const outposts = islets(land, progress, region)
  land.landings = outposts.map((p) => p.landing)
  const buildings =
    level <= 2
      ? homestead(land, progress, periods, region)
      : settle(land, progress, periods, region)
  if (level === 3) villageBank(land, buildings)
  if (!land.young && land.kind === 'mountain') alpineBank(land)
  const grid = roads(buildings)
  const world = populate(
    {
      version: VERSION,
      year,
      wonders: wonders(history, progress),
      theme,
      login: login.toLowerCase(),
      stats: season,
      history,
      periods,
      progress,
      region,
      // Independent of the first year's settlement pattern and of the calendar seed.
      biome: random(region + 47871).pick(biomes),
      settlement: plan,
      identity: identity(region, home),
      land,
      seed,
      mirrored: random(region).next() < 0.5,
      outposts,
      ...buildings,
    },
    grid,
  )
  return personalize(world, personal)
}
