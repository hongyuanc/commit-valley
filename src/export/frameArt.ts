import type { Moment } from '../world/evolution'
import { crest } from '../art/crest'
import { box, type Pen } from '../render/pixels'
import type { World } from '../world/model'
import { findReward } from '../world/progression'
import type { Style } from './film'
import { publicHost } from './live'
import { github, haze, lettering } from './mount'
import { fullDate, spotlight, requirement } from '../ui/landmarks'

function metric(n: number, label: string) {
  return { value: n.toLocaleString('en-US'), unit: n === 1 ? label : label + 's' }
}

const sans = (size: number, weight = 800) =>
  weight + ' ' + size + 'px "Nunito Variable", sans-serif'
const display = (size: number) => size + 'px "Jersey 10", monospace'

function text(
  p: Pen,
  msg: string,
  x: number,
  y: number,
  font: string,
  color: string,
  align: CanvasTextAlign = 'left',
  width = 592,
) {
  p.font = font
  p.fillStyle = color
  p.textAlign = align
  p.textBaseline = 'middle'
  p.fillText(msg, x, y, width)
}

// The replay uses its upper right corner for activity counts throughout
// the loop. Keep the address fixed beside the caption instead.
const markWidth = 176
export function watermark(p: Pen, world: World, style: Style) {
  const { ink } = lettering(world)
  const y = style === 'evolution' ? 364 : style === 'world' ? 16 : 27
  text(p, publicHost, 618, y, display(20), ink + 'ca', 'right', markWidth)
}

/** Never truncate a GitHub handle or lose the source of an imported calendar. */
function signature(p: Pen, owner: string, ink: string, reserved: number, singleLine = false) {
  p.font = sans(20)
  const space = 548 - reserved
  const width = p.measureText(owner).width
  const stacked = !singleLine && reserved > 0 && width > space * 1.4
  const size = stacked ? 18 : 24
  const y = stacked ? 16 : 27
  github(p, 22, y - size / 2, size, ink)
  text(
    p,
    owner,
    30 + size,
    y + 1,
    sans(width > space ? 17 : 20),
    ink,
    'left',
    stacked ? 564 : space,
  )
  return stacked
}

function badge(p: Pen, world: World, x: number, y: number, scale: number) {
  crest(
    world.identity,
    (u, v, c) => box(p, x + u * scale, y + v * scale, scale, scale, c),
    world.theme,
  )
}

export function cardArt(p: Pen, world: World, owner: string, title: string, live: boolean) {
  const { ink, muted, paper } = lettering(world)
  p.font = sans(17, 720)
  const stacked = signature(
    p,
    owner,
    ink,
    live ? markWidth : Math.min(370, p.measureText(title).width),
    live,
  )
  if (stacked) text(p, title, 48, 38, sans(16, 720), ink)
  else if (title) text(p, title, 618, 28, sans(17, 720), ink, 'right', 370)
  const { earned, scores } = world.progress
  if (live) haze(p, world, 74)
  else box(p, 0, 368, 640, 112, paper)
  const center = live ? p.canvas.height - 34 : 424
  const heading = center - (live ? 11 : 13)
  const detail = center + (live ? 14 : 16)
  const labelFont = sans(live ? 15 : 16, live ? 740 : 680)
  badge(p, world, 25, center - 20, 2)
  text(
    p,
    world.identity.name,
    74,
    earned.camp ? heading : center,
    display(live ? 36 : 41),
    ink,
    'left',
    240,
  )
  if (earned.camp) text(p, 'Founded ' + fullDate(earned.camp), 75, detail, labelFont, muted)
  const stat = (x: number, n: number, label: string) => {
    const { value, unit } = metric(n, label)
    text(p, value, x, heading, sans(live ? 26 : 29, 850), ink, 'center', 138)
    text(p, unit, x, detail, labelFont, muted, 'center')
  }
  stat(394, scores.total, 'contribution')
  stat(552, scores.active, 'active day')
}

/** Reserve the same width throughout a replay, even as the totals grow. */
function replayHeader(p: Pen, world: World, owner: string, ink: string) {
  const { scores } = world.progress
  const stacked = signature(p, owner, ink, 368)
  const y = stacked ? 38 : 27
  const stat = (right: number, n: number, label: string, width: number) => {
    const { value, unit } = metric(n, label)
    text(p, unit, right, y + 1, sans(17, 660), ink, 'right')
    const x = right - Math.ceil(p.measureText(unit).width) - 5
    text(p, value, x, y, sans(20, 880), ink, 'right', width)
    return x - Math.ceil(Math.min(width, p.measureText(value).width))
  }
  const start = stat(618, scores.active, 'active day', 52)
  text(p, '·', start - 13, y + 1, sans(20), ink, 'center')
  stat(start - 26, scores.total, 'contribution', 80)
}

/** Use the actual day of a discovery, which can fall between two replay
 * stops. Preserve the relevant activity without exposing the scoring model. */
export function connection(world: World, moment: Moment, complete: boolean) {
  if (complete) return [world.identity.name, '']
  const id = moment.highlight
  const result = spotlight(moment, world.theme)
  if (!id || id === 'scaffold') return [fullDate(moment.date), result]
  const date = fullDate(world.progress.earned[id] ?? moment.date)
  const needs = findReward(id).needs
  const [key, value] = needs[0]
  if (needs.length > 1 || key === 'growth') return [date, result]
  const activity =
    key === 'annual'
      ? value + ' active weeks in a year'
      : key === 'best'
        ? 'a ' + requirement(needs[0])
        : requirement(needs[0])
  return [date, result + ' after ' + activity]
}

export function evolutionArt(
  p: Pen,
  world: World,
  owner: string,
  step: number,
  length: number,
  moment: Moment,
  title: string,
  marked: boolean,
) {
  const { ink } = lettering(world)
  haze(p, world, 44)
  replayHeader(p, world, owner, ink)
  const complete = step === length - 1
  const [label, story] = connection(world, moment, complete)
  if (complete) {
    badge(p, world, 23, 353, 1)
    p.font = sans(17, 720)
    const space = 550 - Math.min(360, p.measureText(title).width)
    text(p, label, 49, 363, display(26), ink, 'left', space)
    if (title) text(p, title, 618, 364, sans(17, 720), ink, 'right', 360)
  } else {
    text(p, label, 22, 364, sans(17), ink)
    if (marked) {
      const x = 22 + Math.ceil(p.measureText(label).width) + 20
      if (story) text(p, '·', x - 10, 364, sans(18), ink, 'center')
      text(p, story, x, 364, sans(17, 720), ink, 'left', 600 - markWidth - x)
    } else text(p, story, 618, 364, sans(17, 720), ink, 'right', 448)
  }
}
