import type { World, Prop } from './model'
import { frames } from '../art/atlas'

/** Only the silhouette changes. The original hillside parcel, approach
 * and chapter remain selectable across all decorations and skins. */
export function skylinePlan(world: World) {
  const { land, personal } = world
  const cathedral = world.wonders.some((w) => w.id === 'cathedral')
  if (!world.progress.earned.market && !cathedral) return
  if (world.sites[0].kind === 'scaffold' && !cathedral && !personal?.focal) return
  const [, y] = land.seat
  const mature = !!world.progress.earned.castle
  const choice =
    personal?.focal ??
    (cathedral
      ? 'cathedral'
      : mature
        ? 'spires'
        : land.kind === 'forest'
          ? 'canopy'
          : world.progress.earned.observatory
            ? 'orrery'
            : 'belfry')
  const height = mature
    ? world.progress.earned.airship
      ? 88
      : 80
    : cathedral
      ? 80
      : land.young
        ? 64
        : 70
  const top = Math.max(17, y - height)

  return { choice, top, height, cathedral, mature }
}
export function siteHeight(world: World, site: Prop) {
  const plan = site === world.sites[0] ? skylinePlan(world) : undefined
  return plan ? site.at[1] - plan.top + (plan.choice === 'spires' ? 13 : 5) : frames[site.kind][3]
}
