import type { Day } from '../data/calendar'

/** Territory follows volume. Achievements deliberately have independent
 * criteria. A Kingdom can have a workshop instead of a castle. */
export const stages = [
  { level: 1, name: 'Homestead', at: 0, reward: 'A hillside camp' },
  { level: 2, name: 'Settlement', at: 25, reward: 'A new garden island' },
  { level: 3, name: 'Village', at: 100, reward: 'A market and room for neighbors' },
  { level: 4, name: 'Town', at: 500, reward: 'A civic square and paved roads' },
  { level: 5, name: 'Kingdom', at: 1000, reward: 'A walled harbor' },
  { level: 6, name: 'Empire', at: 2500, reward: 'Outer islands and an airship' },
] as const
export type Stage = (typeof stages)[number]
export function territory(total: number): Stage {
  return stages.findLast((stage) => total >= stage.at) ?? stages[0]
}

export const units = {
  total: 'contributions',
  active: 'active days',
  best: 'day streak',
  peak: 'in one day',
  weeks: 'weeks with 3+ active days',
  months: 'active months',
  years: 'active years',
  heavy: 'days with 10+ contributions',
}

export type Metric = keyof typeof units
type Goal = readonly [Metric, number]
type Rule = { id: string; name: string; needs: readonly Goal[] }

export const catalog = [
  { id: 'camp', name: 'Campsite', needs: [['total', 1]] },
  { id: 'cottage', name: 'Cottage', needs: [['total', 10]] },
  { id: 'wheat', name: 'Wheat farm', needs: [['active', 7]] },
  { id: 'bridge', name: 'Wooden bridge', needs: [['best', 7]] },
  { id: 'garden', name: 'Kitchen garden', needs: [['total', 25]] },
  { id: 'tower', name: 'Watchtower', needs: [['best', 14]] },
  { id: 'sheep', name: 'Sheep pasture', needs: [['active', 30]] },
  { id: 'mill', name: 'Windmill', needs: [['active', 50]] },
  { id: 'market', name: 'Market stall', needs: [['total', 100]] },
  { id: 'orchard', name: 'Apple orchard', needs: [['weeks', 6]] },
  { id: 'stone', name: 'Grand stone bridge', needs: [['best', 30]] },
  { id: 'smithy', name: 'Blacksmith', needs: [['total', 250]] },
  { id: 'observatory', name: 'Observatory', needs: [['peak', 50]] },
  {
    id: 'forge',
    name: 'Grand forge',
    needs: [
      ['total', 250],
      ['heavy', 10],
    ],
  },
  { id: 'district', name: 'Guild quarter', needs: [['months', 6]] },
  { id: 'fountain', name: 'Town fountain', needs: [['total', 500]] },
  { id: 'harbor', name: 'Fortified harbor', needs: [['total', 1000]] },
  {
    id: 'castle',
    name: 'Hilltop castle',
    needs: [
      ['total', 1000],
      ['active', 100],
    ],
  },
  { id: 'dragon', name: 'Sky dragon', needs: [['best', 100]] },
  { id: 'airship', name: 'Royal airship', needs: [['total', 2500]] },
  { id: 'citadel', name: 'Imperial citadel', needs: [['total', 5000]] },
  { id: 'ancient', name: 'Ancient world tree', needs: [['years', 10]] },
] as const satisfies readonly Rule[]

export type Reward = (typeof catalog)[number]['id']
export type Unlock = (typeof catalog)[number]
/** Only the newest visible form has a pin. Earlier rewards remain earned. */
export const upgrades: Partial<Record<Reward, Reward>> = {
  camp: 'cottage',
  bridge: 'stone',
  smithy: 'forge',
  castle: 'citadel',
}
export interface Progress {
  stage: Stage
  scores: Record<Metric, number>
  earned: Partial<Record<Reward, string>>
}

const dayMs = 86_400_000

/** Fold the dated record once. Track first attainment, not just the final
 * score. A gap in the archive never extends a streak. Weeks start Monday UTC. */
export function progression(history: Day[]): Progress {
  const scores = { total: 0, active: 0, best: 0, peak: 0, weeks: 0, months: 0, years: 0, heavy: 0 }
  const earned: Progress['earned'] = {}
  let last = 0,
    run = 0,
    week = 0,
    weekdays = 0,
    month = '',
    year = ''
  let pending: Unlock[] = [...catalog]
  for (const { date, count } of history) {
    if (!count) continue
    const serial = Date.parse(date) / dayMs
    if (last !== serial - 1) run = 0
    last = serial
    const w = Math.floor((serial + 3) / 7)
    if (week !== w) {
      week = w
      weekdays = 0
    }
    if (++weekdays === 3) scores.weeks++
    if (month !== date.slice(0, 7)) {
      month = date.slice(0, 7)
      scores.months++
    }
    if (year !== date.slice(0, 4)) {
      year = date.slice(0, 4)
      scores.years++
    }
    scores.active++
    scores.total += count
    scores.best = Math.max(scores.best, ++run)
    scores.peak = Math.max(scores.peak, count)
    if (count >= 10) scores.heavy++
    pending = pending.filter(({ id, needs }) => {
      if (!needs.every(([metric, value]) => scores[metric] >= value)) return true
      earned[id] = date
      return false
    })
  }
  return { stage: territory(scores.total), scores, earned }
}

export function fraction({ scores }: Progress, goal: Unlock) {
  return Math.min(1, ...goal.needs.map(([metric, value]) => scores[metric] / value))
}
export function upcoming(progress: Progress) {
  return catalog
    .filter((goal) => !progress.earned[goal.id])
    .sort((a, b) => fraction(progress, b) - fraction(progress, a))
}
export function nextStage({ stage }: Progress): Stage | undefined {
  return stages.find((item) => item.level === stage.level + 1)
}
export function findReward(id: Reward) {
  return catalog.find((goal) => goal.id === id)!
}
