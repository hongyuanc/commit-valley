import type { Moment } from '../world/evolution'
import { crest } from '../art/crest'
import { art, inks } from '../art/symbols'
import { box, type Pen } from '../render/pixels'
import type { World } from '../world/model'
import { catalog, fraction, nextStage, upcoming } from '../world/progression'
import { district, rewardName } from '../ui/naming'
import type { Theme } from '../world/themes'
import { mounts, jewel, binding, rule } from './mount'
import { fullDate, countLabel, spotlight } from '../ui/landmarks'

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

export function cardArt(p: Pen, world: World, owner: string) {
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
  text(p, stage.name, 617, 27, 31, accent, 'right', 175, true)
  text(p, district(land.kind, theme), 617, 47, 13, light, 'right', 200)
  p.font = '31px "Jersey 10", monospace'
  const end = 617 - Math.min(175, p.measureText(stage.name).width)
  for (let i = 0; i < 6; i++) jewel(p, theme, Math.round(end) - 78 + i * 13, 25, i < stage.level)
  rule(p, theme, 59)

  box(p, 0, 368, 640, 112, paper)
  rule(p, theme, 366)
  const score = (x: number, name: 'sprout' | 'sun' | 'flame', n: number, label: string) => {
    symbol(p, theme, name, x, 382)
    text(p, num(n), x + 43, 390, 33, ink, 'left', 132, true)
    text(p, label, x + 43, 411, 14, subtle)
  }
  score(39, 'sprout', scores.total, 'Contributions')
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
  text(p, discovered + ' / ' + catalog.length + ' discovered', 607, 456, 14, counter, 'right', 180)
  binding(p, theme)
}

export function evolutionArt(
  p: Pen,
  world: World,
  owner: string,
  step: number,
  length: number,
  moment: Moment,
) {
  const {
    identity,
    progress: { stage, scores },
    history,
  } = world
  const { theme } = world
  const { light, deep, accent, panel, caption: subtle, off } = mounts[theme]
  box(p, 0, 0, 640, 49, panel)
  box(p, 0, 47, 640, 2, deep)
  box(p, 0, 46, 640, 1, accent)
  badge(p, world, 19, 3)
  text(p, identity.name, 62, 18, 34, deep, 'left', 340, true)
  text(p, identity.name, 62, 16, 34, light, 'left', 340, true)
  text(p, owner, 63, 36, 14, subtle, 'left', 350)
  const date = fullDate(history.at(-1)!.date)
  text(p, date, 619, 18, 30, deep, 'right', 205, true)
  text(p, date, 619, 16, 30, light, 'right', 205, true)
  const feature = spotlight(moment, theme)
  const caption =
    feature ||
    (step === length - 1
      ? Object.keys(world.progress.earned).length + ' / ' + catalog.length + ' discovered'
      : countLabel(scores.active, 'active day'))
  text(p, caption, 619, 36, 14, subtle, 'right', 178)
  if (feature) jewel(p, theme, Math.round(606 - Math.min(178, p.measureText(caption).width)), 36)
  // The same stops as the scrubber. The full island fits between the rails.
  box(p, 0, 351, 640, 33, panel)
  box(p, 0, 351, 640, 2, deep)
  box(p, 0, 353, 640, 1, accent)
  const x = 175,
    w = 290,
    done = length === 1 ? w : Math.round((w * step) / (length - 1))
  box(p, x, 368, w, 5, deep)
  box(p, x + 1, 369, w - 2, 3, off)
  box(p, x, 369, done, 3, accent)
  for (let i = 0; i < length; i++) {
    const u = length === 1 ? x + w : Math.round(x + (i * w) / (length - 1))
    jewel(p, theme, u, 370, i <= step)
    if (i === step) {
      box(p, u - 1, 360, 3, 3, light)
      box(p, u - 3, 358, 7, 3, light)
      box(p, u - 2, 358, 5, 2, accent)
    }
  }
  text(p, stage.name, 19, 369, 29, light, 'left', 144, true)
  text(p, countLabel(scores.growth, 'growth point'), 621, 369, 14, light, 'right', 144)
}
