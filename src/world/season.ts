import type { Stats } from '../data/calendar'

export const lanternThreshold = 8

/** These details belong to the live window. A long break dims the village
 * lights and leaves seedlings in the fields without revoking the trade. */
export function season({ total, active }: Pick<Stats, 'total' | 'active'>) {
  const average = active ? total / active : 0
  return { average, lanterns: average >= lanternThreshold, harvest: active >= 7 }
}
