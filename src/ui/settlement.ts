import type { World } from '../world/model'
import { district } from './naming'
import { fullDate, requirement } from './landmarks'
import { weekdays, type Distinction } from '../world/titles'
import { findReward } from '../world/progression'

export function titleReason({ reward, reason }: Distinction) {
  return reward ? findReward(reward).needs.map(requirement).join(' and ') : reason
}

export function pattern(world: World) {
  const plan = world.settlement
  if (!plan) return ''
  return {
    forest: 'Weekends',
    islands: weekdays[plan.weekday] + 's',
    mountain: 'Sprints & breaks',
    town: 'Near-daily activity',
    lake: 'Scattered days',
    river: 'Regular activity',
  }[plan.kind]
}

/** Use the actual observations that selected the layout, even after the
 * player adds hundreds more active days. */
export function homeStory(world: World) {
  const plan = world.settlement
  if (!plan)
    return 'A pond and a fireside cat keep you company. Your first 300 growth points will decide where the village grows.'
  const { active, busiest, weekday, weekends, longest, run, span, founded, kind } = plan
  const reason = {
    forest: `${weekends} of your first ${active} active days fell on weekends`,
    islands: `${busiest} of your first ${active} active days fell on ${weekdays[weekday]}s`,
    mountain: `Your early activity included a ${run}-day streak and a ${longest}-day break`,
    town: `You contributed on ${active} of the first ${span} recorded days after you started`,
    lake: `Your first ${active} active days were spread across ${span} recorded days`,
    river: `You contributed on ${active} of the first ${span} recorded days after you started`,
  }[kind]
  return `${reason}. That pattern shaped your ${district(kind, world.theme)} when the market opened on ${fullDate(founded)}.`
}
