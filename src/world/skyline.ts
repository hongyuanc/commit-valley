import type { World, Prop } from './model'
import { frames } from '../art/atlas'

/** Pick one complete landmark for the original plot and chapter. The
 * regional treehouse, inn and lighthouse have their own finished roofs. */
export function skylinePlan(world: World) {
  const { land, personal } = world
  const cathedral = world.wonders.some((w) => w.id === 'cathedral')
  if (!world.progress.earned.market && !cathedral) return
  const { kind } = world.sites[0]
  if (kind === 'scaffold') return
  if (
    !personal?.focal &&
    !cathedral &&
    (kind === 'treehouse' || kind === 'inn' || kind === 'lighthouse')
  )
    return
  const [, y] = land.seat
  const mature = !!world.progress.earned.castle
  const choice =
    personal?.focal ??
    (cathedral
      ? 'cathedral'
      : mature
        ? 'spires'
        : world.progress.earned.observatory
          ? 'orrery'
          : 'belfry')
  const height = mature && world.progress.earned.airship ? 88 : mature || cathedral ? 80 : 78
  const top = choice === 'canopy' ? y - frames.worldTree[3] : Math.max(17, y - height)
  // Painter's order. The rear bell tower rises above the far aisle.
  const turrets =
    choice === 'cathedral' || choice === 'spires'
      ? ([
          { dx: 19, top: top + (choice === 'cathedral' ? 9 : 15) },
          { dx: -17, top: top + (choice === 'cathedral' ? 21 : 25) },
        ] as const)
      : undefined
  return { choice, top, turrets } as const
}

export function siteHeight(world: World, site: Prop) {
  const plan = site === world.sites[0] ? skylinePlan(world) : undefined
  if (!plan) return frames[site.kind][3]
  const finial = plan.choice === 'spires' ? 13 : plan.choice === 'canopy' ? 0 : 7
  return site.at[1] - plan.top + finial
}
