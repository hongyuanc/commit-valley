import type { Highlight } from './discovery'
import { shiftDay, YEAR, type Day } from '../data/calendar'
import { generate } from './generate'
import { castleWork } from './landmarks'
import type { World } from './model'
import { catalog, progression, territory, upgrades, type Reward } from './progression'

export interface Moment {
  index: number
  date: string
  total: number
  growth: number
  level: number
  rewards: Reward[]
  highlight?: Highlight
}

const important: Reward[] = [
  'library',
  'castle',
  'dragon',
  'ancient',
  'airship',
  'mill',
  'observatory',
  'stone',
  'bridge',
  'cottage',
]

// Keep the most legible cause-and-effect moments on their actual days.
// At most five extra stops alongside six stages, construction and the end.
const featured: Reward[] = ['cottage', 'bridge', 'stone', 'castle', 'dragon']

/** Keep actual dates. Never spread a productive day across invented weeks.
 * Preserve every expansion, even when several happen in the first month.
 * Fill the remaining space with unlocks and well-spaced active dates. */
export function evolution({ history, progress }: Pick<World, 'history' | 'progress'>): Moment[] {
  const byDate = new Map<string, Reward[]>()
  for (const { id } of catalog) {
    const date = progress.earned[id]
    if (!date) continue
    const ids = byDate.get(date) ?? []
    ids.push(id)
    byDate.set(date, ids)
  }
  const last = history.length - 1
  let works = false,
    level = 0
  const picked: Moment[] = []
  const options: Moment[] = []
  progression(history, (index, scores) => {
    const { date } = history[index]
    const { total, growth } = scores
    const stage = territory(growth)
    const construction = castleWork(scores)
    const moment: Moment = {
      index,
      date,
      total,
      growth,
      level: stage.level,
      rewards: byDate.get(date) ?? [],
    }
    if (construction && !works) moment.highlight = 'scaffold'
    if (
      stage.level !== level ||
      index === last ||
      (construction && !works) ||
      moment.rewards.some((id) => featured.includes(id))
    )
      picked.push(moment)
    else if (growth !== progress.scores.growth || moment.rewards.length) options.push(moment)
    works = construction
    level = stage.level
  })

  // A long archive gets the same twelve-second reading time as one year.
  // Blend elapsed days and growth so a decade of bursts remains readable.
  const start = picked[0].index
  const position = (m: Moment) =>
    0.55 * Math.sqrt(m.growth / (progress.scores.growth || 1)) +
    (0.45 * (m.index - start)) / Math.max(1, last - start)
  while (picked.length < 10 && options.length) {
    let best = 0
    let choice = -1
    const positions = picked.map(position)
    for (let i = 0; i < options.length; i++) {
      const m = options[i]
      const x = position(m)
      const gap = Math.min(...positions.map((v) => Math.abs(v - x)))
      const priority = m.rewards.some((id) => important.includes(id))
        ? 0.105
        : m.rewards.length
          ? 0.047
          : 0
      const score = gap + priority
      if (score > best) {
        best = score
        choice = i
      }
    }
    if (choice === -1 || best < 0.022) break
    picked.push(...options.splice(choice, 1))
  }
  picked.sort((a, b) => a.index - b.index)
  return picked.map((m, i) => {
    const rewards = catalog
      .filter(({ id }) => {
        const date = progress.earned[id]
        return date && date <= m.date && (!i || date > picked[i - 1].date)
      })
      .map((g) => g.id)
    // Name one discovery per scene. Prefer the exact day and avoid
    // calling attention to a smaller version of an upgraded landmark.
    const visible = rewards.filter((id) => {
      const next = upgrades[id]
      const date = next && progress.earned[next]
      return !date || date > m.date
    })
    const exact = visible.filter((id) => m.rewards.includes(id))
    const candidates = exact.length ? exact : visible
    const highlight =
      m.highlight ?? important.find((id) => candidates.includes(id)) ?? candidates.at(-1)
    return { ...m, rewards, highlight }
  })
}

/** In an interim frame, unobserved calendar squares are empty. Only the
 * real prefix feeds achievements. Reuse the original world at the finish
 * since the most recent graph can differ from its historical high water. */
export function atMoment(world: World, moment: Moment): World {
  if (moment.index === world.history.length - 1) return world
  const history = world.history.slice(0, moment.index + 1)
  if (world.year !== undefined)
    return generate(
      { login: world.login, year: world.year, days: history, personal: world.personal },
      history,
      world.theme,
    )
  const recent = new Map(history.slice(-YEAR).map((d) => [d.date, d.count]))
  const days: Day[] = Array.from({ length: YEAR }, (_, i) => {
    const date = shiftDay(moment.date, i + 1 - YEAR)
    return { date, count: recent.get(date) ?? 0 }
  })
  return generate({ login: world.login, days, personal: world.personal }, history, world.theme)
}
