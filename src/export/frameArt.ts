import type { Moment } from '../world/evolution'
import { crest } from '../art/crest'
import { art, inks } from '../art/symbols'
import { box, type Pen } from '../render/pixels'
import type { World } from '../world/model'
import { catalog, fraction, nextStage, upcoming, findReward } from '../world/progression'
import { district, rewardName } from '../ui/naming'
import type { Theme } from '../world/themes'
import { mounts, jewel, binding, rule } from './mount'
import { fullDate, countLabel, spotlight, requirement } from '../ui/landmarks'
import { pattern } from '../ui/settlement'

const num = (n: number) => n.toLocaleString('en-US')

/** Fonts are bundled locally and drawn into the exported pixels. Keep the
 * full handle even at GitHub's username length limit. */
function text(
  p: Pen,
  msg: string,
  x: number,
  y: number,
  size: number,
  color: string,
  align: CanvasTextAlign = 'left',
  width = 600,
  display = false,
) {
  p.font = display
    ? size + 'px "Jersey 10", monospace'
    : '850 ' + size + 'px "Nunito Variable", sans-serif'
  p.fillStyle = color
  p.textAlign = align
  p.textBaseline = 'middle'
  p.fillText(msg, x, y, width)
}

function badge(p: Pen, world: World, x: number, y: number, scale = 2) {
  crest(
    world.identity,
    (u, v, c) => box(p, x + u * scale, y + v * scale, scale, scale, c),
    world.theme,
  )
}

function symbol(p: Pen, theme: Theme, name: 'sprout' | 'sun' | 'flame', x: number, y: number) {
  art[name].forEach((row, v) =>
    [...row].forEach((c, u) => {
      if (c !== ' ') box(p, x + u * 2, y + v * 2, 2, 2, inks[theme][c])
    }),
  )
}

export function cardArt(p: Pen, world: World, owner: string, title: string) {
  const { progress, identity, land, theme } = world
  const {
    ink,
    paper,
    panel,
    deep,
    light,
    accent,
    caption,
    label: subtle,
    divider,
    line,
    track,
    fill: bar,
    glint,
    counter,
  } = mounts[theme]
  const { scores, stage } = progress
  box(p, 0, 0, 640, 63, deep)
  box(p, 0, 9, 640, 51, panel)
  badge(p, world, 20, 14)
  text(p, identity.name, 66, 28, 36, deep, 'left', 310, true)
  text(p, identity.name, 66, 26, 36, light, 'left', 310, true)
  text(p, owner, 67, 47, 14, caption, 'left', 344)
  text(p, title || stage.name, 617, 27, 30, accent, 'right', 237, true)
  const founded = progress.earned.camp
  text(
    p,
    founded ? 'Founded ' + fullDate(founded) : 'First season',
    617,
    47,
    13,
    light,
    'right',
    196,
  )
  rule(p, theme, 59)

  box(p, 0, 368, 640, 112, paper)
  rule(p, theme, 366)
  const score = (x: number, name: 'sprout' | 'sun' | 'flame', n: number, label: string) => {
    symbol(p, theme, name, x, 382)
    text(p, num(n), x + 43, 390, 33, ink, 'left', 132, true)
    text(p, label, x + 43, 411, 14, subtle, 'left', 140)
  }
  score(23, 'sprout', scores.total, 'GitHub contributions')
  score(247, 'sun', scores.active, 'Active days')
  score(449, 'flame', scores.weeks, 'Active weeks')
  for (const x of [214, 424]) {
    box(p, x, 382, 2, 36, divider)
    box(p, x + 2, 382, 1, 36, line)
  }
  const next = nextStage(progress)
  const goal = upcoming(progress)[0]
  const discovered = Object.keys(progress.earned).length
  const fill = next ? scores.growth / next.at : goal ? fraction(progress, goal) : 1
  const target = next
    ? 'Next expansion  ·  ' + next.name + ' at ' + num(next.at) + ' pts'
    : goal
      ? 'Next discovery  ·  ' + rewardName(goal.id, theme)
      : 'All discoveries earned'
  box(p, 33, 430, 574, 11, ink)
  box(p, 35, 432, 570, 7, track)
  const length = Math.round(fill * 570)
  if (length > 0) {
    box(p, 35, 432, length, 7, bar)
    box(p, 35, 432, length, 3, glint)
  }
  for (let i = 1; i < 10; i++) box(p, 35 + 57 * i, 432, 1, 7, ink + '80')
  text(p, target, 33, 456, 14, ink, 'left', 380)
  text(
    p,
    world.settlement
      ? district(land.kind, theme)
      : discovered + ' / ' + catalog.length + ' discovered',
    607,
    456,
    14,
    counter,
    'right',
    180,
  )
  binding(p, theme)
}

/** Completed frames explain the settlement. In between, keep a milestone
 * next to the activity that earned it, even if playback is paused. */
export function connection(world: World, moment: Moment, complete: boolean) {
  const {
    theme,
    progress: { scores },
    land,
  } = world
  if (world.settlement && (complete || moment.highlight === 'market')) {
    return [pattern(world), district(land.kind, theme)]
  }
  const id = moment.highlight
  if (!complete && id && id !== 'scaffold') {
    const needs = findReward(id).needs
    const why = needs
      .map((goal) => (goal[0] === 'annual' ? '40 active weeks in 52' : requirement(goal)))
      .join(' + ')
    return [why, spotlight(moment, theme)]
  }
  return [
    countLabel(scores.active, 'active day'),
    id === 'scaffold' ? spotlight(moment, theme) : world.progress.stage.name,
  ]
}

export function evolutionArt(
  p: Pen,
  world: World,
  owner: string,
  step: number,
  length: number,
  moment: Moment,
  title: string,
) {
  const {
    identity,
    progress: { scores, earned },
    theme,
  } = world
  const { light, deep, accent, panel, caption, off } = mounts[theme]
  const complete = step === length - 1
  box(p, 0, 0, 640, 49, panel)
  box(p, 0, 47, 640, 2, deep)
  box(p, 0, 46, 640, 1, accent)
  badge(p, world, 17, 3)
  text(p, identity.name, 60, 18, 34, deep, 'left', 290, true)
  text(p, identity.name, 60, 16, 34, light, 'left', 290, true)
  text(p, owner, 61, 36, 14, caption, 'left', 291)
  const count = countLabel(scores.total, 'GitHub contribution')
  text(p, count, 622, 18, 28, deep, 'right', 260, true)
  text(p, count, 622, 16, 28, light, 'right', 260, true)
  const n = Object.keys(earned).length
  const summary =
    countLabel(scores.active, 'active day') +
    '  ·  ' +
    (complete
      ? n + (n === 1 ? ' discovery' : ' discoveries')
      : countLabel(scores.weeks, 'active week'))
  text(p, summary, 622, 36, 14, caption, 'right', 260)
  box(p, 0, 351, 640, 33, panel)
  box(p, 0, 351, 640, 2, deep)
  box(p, 0, 353, 640, 1, off)
  box(p, 0, 353, complete ? 640 : Math.round((640 * step) / (length - 1)), 1, accent)
  const date = fullDate(moment.date)
  const label = complete
    ? title || (earned.camp ? 'Founded ' + fullDate(earned.camp) : identity.name)
    : date
  jewel(p, theme, 22, 369)
  text(p, label, 35, 369, 26, accent, 'left', 195, true)
  const [cause, result] = connection(world, moment, complete)
  text(p, result, 622, 369, 26, light, 'right', 170, true)
  const arrow = 622 - Math.round(Math.min(170, p.measureText(result).width)) - 26
  box(p, arrow, 369, 13, 2, accent)
  for (let i = -5; i <= 5; i++) box(p, arrow + 12 - Math.abs(i), 369 + i, 3, 1, accent)
  text(p, cause, arrow - 9, 370, 16, caption, 'right', arrow - 250)
}
