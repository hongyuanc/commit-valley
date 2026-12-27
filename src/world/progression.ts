import type { Day } from '../data/calendar'

export const stages = [
  { level: 1, name: 'Homestead', at: 0, reward: 'A hillside camp' },
  { level: 2, name: 'Hamlet', at: 75, reward: 'A new garden island' },
  { level: 3, name: 'Village', at: 300, reward: 'A neighborhood market' },
  { level: 4, name: 'Township', at: 700, reward: 'A fountain and paved roads' },
  { level: 5, name: 'Flourishing Valley', at: 1400, reward: 'A hilltop building plot' },
  { level: 6, name: 'Grand Valley', at: 2600, reward: 'An airship over the valley' },
] as const
export type Stage = (typeof stages)[number]
export function territory(growth: number): Stage {
  return stages.findLast((stage) => growth >= stage.at) ?? stages[0]
}

export const dailyBands = [
  { min: 1, points: 5 },
  { min: 2, points: 6 },
  { min: 4, points: 7 },
  { min: 8, points: 8 },
  { min: 16, points: 9 },
  { min: 31, points: 10 },
] as const
export const weekBonus = 10
export const monthBonus = 20

export function dailyGrowth(count: number) {
  return dailyBands.findLast((band) => count >= band.min)?.points ?? 0
}

export const units = {
  growth: 'growth points',
  active: 'active days',
  best: 'day streak',
  weeks: 'active weeks',
  annual: 'active weeks in 52 weeks',
  months: 'active months',
  years: 'active years',
}

export type Metric = keyof typeof units
export type Scores = Record<Metric, number> & { total: number; daily: number }
type Goal = readonly [Metric, number]
type Rule = { id: string; name: string; needs: readonly Goal[] }

export const catalog = [
  { id: 'camp', name: 'Campsite', needs: [['active', 1]] },
  { id: 'cottage', name: 'First cottage', needs: [['active', 5]] },
  { id: 'bridge', name: 'Wooden bridge', needs: [['weeks', 3]] },
  { id: 'tower', name: 'Watchtower', needs: [['best', 5]] },
  { id: 'wheat', name: 'Wheat farm', needs: [['active', 7]] },
  { id: 'garden', name: 'Kitchen garden', needs: [['growth', stages[1].at]] },
  { id: 'orchard', name: 'Apple orchard', needs: [['weeks', 10]] },
  { id: 'sheep', name: 'Sheep pasture', needs: [['active', 18]] },
  { id: 'market', name: 'Market stall', needs: [['growth', stages[2].at]] },
  { id: 'mill', name: 'Windmill', needs: [['active', 30]] },
  {
    id: 'observatory',
    name: 'Observatory',
    needs: [
      ['months', 4],
      ['growth', stages[2].at],
    ],
  },
  { id: 'smithy', name: 'Blacksmith', needs: [['weeks', 18]] },
  { id: 'district', name: 'Guild quarter', needs: [['weeks', 20]] },
  { id: 'stone', name: 'Stone bridge', needs: [['weeks', 26]] },
  {
    id: 'forge',
    name: 'Artisan forge',
    needs: [
      ['months', 8],
      ['weeks', 18],
    ],
  },
  { id: 'fountain', name: 'Town fountain', needs: [['growth', stages[3].at]] },
  {
    id: 'harbor',
    name: 'Fishing village',
    needs: [
      ['months', 7],
      ['growth', 900],
    ],
  },
  {
    id: 'castle',
    name: 'Hilltop castle',
    needs: [
      ['growth', stages[4].at],
      ['active', 80],
    ],
  },
  { id: 'dragon', name: 'Sky dragon', needs: [['annual', 40]] },
  { id: 'airship', name: 'Valley airship', needs: [['growth', stages[5].at]] },
  {
    id: 'library',
    name: 'Lakeside academy',
    needs: [
      ['months', 24],
      ['growth', stages[4].at],
    ],
  },
  { id: 'ancient', name: 'Ancient world tree', needs: [['years', 10]] },
] as const satisfies readonly Rule[]

export type Reward = (typeof catalog)[number]['id']
export type Unlock = (typeof catalog)[number]
export const upgrades: Partial<Record<Reward, Reward>> = {
  camp: 'cottage',
  bridge: 'stone',
  smithy: 'forge',
}
export interface Progress {
  stage: Stage
  scores: Scores
  earned: Partial<Record<Reward, string>>
}

const dayMs = 86_400_000

/** The source is the sorted, deduplicated UTC record. Both the Chronicle
 * and the replay consume the same dated changes. Daily volume is capped
 * at ten points. Returning in a new week or month earns a separate bonus. */
export function progression(
  history: Day[],
  onDay?: (index: number, scores: Readonly<Scores>) => void,
): Progress {
  const scores: Scores = {
    total: 0,
    active: 0,
    best: 0,
    weeks: 0,
    months: 0,
    years: 0,
    annual: 0,
    daily: 0,
    growth: 0,
  }
  const earned: Progress['earned'] = {}
  let last = -Infinity
  let run = 0
  let month = ''
  let year = ''
  const recentWeeks: number[] = []
  let pending: Unlock[] = [...catalog]
  for (const [index, { date, count }] of history.entries()) {
    if (count) {
      const serial = Date.parse(date) / dayMs
      if (last !== serial - 1) run = 0
      last = serial
      // Monday UTC starts each week. Track the best rolling year, so
      // neither December nor a break can take the dragon away.
      const week = Math.floor((serial + 3) / 7)
      if (recentWeeks.at(-1) !== week) {
        scores.weeks++
        while (recentWeeks.length && week - recentWeeks[0] >= 52) recentWeeks.shift()
        recentWeeks.push(week)
        scores.annual = Math.max(scores.annual, recentWeeks.length)
      }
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
      scores.daily += dailyGrowth(count)
      scores.growth =
        scores.daily + weekBonus * (scores.weeks - 1) + monthBonus * (scores.months - 1)
      pending = pending.filter(({ id, needs }) => {
        if (!needs.every(([metric, value]) => scores[metric] >= value)) return true
        earned[id] = date
        return false
      })
    }
    if (count || index === history.length - 1) onDay?.(index, scores)
  }
  return { stage: territory(scores.growth), scores, earned }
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
