import { skylinePlan } from '../world/skyline'
import type { WorldSelection } from '../data/books'
import { countLabel, fullDate } from '../ui/landmarks'
import { rewardName, title } from '../ui/naming'
import { place } from '../world/discovery'
import type { World } from '../world/model'
import type { Reward } from '../world/progression'
import { themeName, type Theme } from '../world/themes'

export const repository = 'https://github.com/hongyuanc/commit-valley'
export const invitation = 'Grow yours with Commit Valley'

export function growLink(theme: Theme, origin: string) {
  return origin ? origin + '/?grow=1&theme=' + theme : repository + '#grow-your-first-valley'
}

const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/** Count actual seven-day intervals. Forty active weeks alone needn't
 * be consecutive, fall on one weekday or contain just one contribution. */
function weeklyHabit({ history }: World) {
  const days = history.filter((day) => day.count)
  if (days.length < 40) return
  const first = new Date(days[0].date)
  if (days.every((d, i) => d.count === 1 && Date.parse(d.date) === first.valueOf() + i * 604800000))
    return weekdays[first.getUTCDay()]
}

const highlights: Reward[] = [
  'ancient',
  'airship',
  'dragon',
  'castle',
  'harbor',
  'stone',
  'mill',
  'tower',
  'bridge',
  'cottage',
  'camp',
]

export function milestone(world: World) {
  const {
    theme,
    progress: { scores, earned },
  } = world
  const reward = highlights.find((id) => earned[id] && place(world, id))
  const name = world.identity.name
  if (!reward) {
    const hearth = theme === 'neon' ? 'reactor' : 'campfire'
    return (
      'My GitHub valley starts with a ' +
      title('tent', theme).toLowerCase() +
      ', a ' +
      hearth +
      ' and a ' +
      (world.personal?.companion ?? 'cat') +
      ' by the pond.'
    )
  }
  if (skylinePlan(world)?.choice === 'cathedral') {
    return `My GitHub contributions grew ${name}. A 60-day streak built the cathedral on the hill.`
  }
  if (world.wonders.some((w) => w.id === 'hollow') && reward !== 'ancient') {
    return `My GitHub contributions grew ${name}. The caves lit up after my third return from a break of two weeks or more.`
  }
  const feature = rewardName(reward, theme).toLowerCase()
  const date = fullDate(earned[reward]!)
  if (reward === 'dragon') {
    const day = weeklyHabit(world)
    if (day)
      return (
        'I made one GitHub contribution every ' +
        day +
        ' for ' +
        scores.weeks +
        ' weeks. On the 40th, a ' +
        feature +
        ' moved in.'
      )
    return `After 40 active weeks on GitHub, a ${feature} moved into ${name} on ${date}.`
  }
  if (reward === 'camp') {
    const more = 5 - scores.active
    const next = rewardName('cottage', theme).toLowerCase()
    return (
      'I set up my ' +
      feature +
      ' on ' +
      date +
      '. ' +
      (more === 1
        ? 'One more active day on GitHub earns'
        : more + ' more active days on GitHub earn') +
      ' my ' +
      next +
      '.'
    )
  }
  const days = scores.active.toLocaleString('en-US')
  const beginning = `I grew ${name} over ${days} active days on GitHub. `
  switch (reward) {
    case 'ancient':
      return beginning + 'After ten active years, the ' + feature + ' took root on ' + date + '.'
    case 'airship':
      return beginning + `My ${theme === 'meadow' ? 'airship' : feature} took flight on ${date}.`
    case 'castle':
      return beginning + 'I got the keys to my ' + feature + ' on ' + date + '.'
    case 'harbor':
      return beginning + 'The first boat docked at my ' + feature + ' on ' + date + '.'
    case 'mill':
      return beginning + 'On my 30th active day, the ' + feature + ' started turning.'
    case 'bridge':
    case 'stone':
      return beginning + 'I crossed the ' + feature + ' for the first time on ' + date + '.'
    case 'tower':
      return beginning + 'A five-day streak raised my ' + feature + ' on ' + date + '.'
    default:
      return beginning + 'I built my ' + feature + ' on ' + date + '.'
  }
}

export interface Profile {
  caption: string
  alt: string
  href: string
  hosted: boolean
}

export function profile(
  world: World,
  source: WorldSelection['source'],
  origin: string,
  title = '',
): Profile {
  const prefix =
    (source === 'example'
      ? 'Fictional example · '
      : source === 'file'
        ? 'Imported calendar · '
        : '') + (world.year ? world.year + ' · ' : '')
  const { total, active } = world.progress.scores
  return {
    caption: prefix + milestone(world),
    alt:
      prefix +
      world.identity.name +
      ', a pixel valley in ' +
      themeName[world.theme] +
      ' · ' +
      countLabel(total, 'GitHub contribution') +
      ' across ' +
      countLabel(active, 'active day') +
      (title ? ' · ' + title : ''),
    href: growLink(world.theme, origin),
    hosted: Boolean(origin),
  }
}
