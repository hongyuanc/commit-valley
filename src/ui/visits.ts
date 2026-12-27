import type { Chapter } from '../data/calendar'
import { place, type Place } from '../world/discovery'
import type { World } from '../world/model'
import type { Reward } from '../world/progression'

/** A pin from the Chronicle can point at a field, animal or crossing.
 * These are temporary. They don't add hit areas on top of existing sites. */
export type Pin = Place & { kind: null; reward: Reward; chapter: Chapter }
export type Visit = World['sites'][number] | Pin

export function locate(world: World, reward: Reward): Visit | undefined {
  const site = world.sites.find(
    (s) => s.reward === reward || (reward === 'castle' && s.kind === 'scaffold'),
  )
  if (site) return site
  const spot = place(world, reward)
  if (!spot) return
  const date = world.progress.earned[reward]
  const chapter =
    world.periods.find((p) => p.days.some((d) => d.date === date)) ?? world.periods.at(-1)!
  return { ...spot, kind: null, reward, chapter }
}
