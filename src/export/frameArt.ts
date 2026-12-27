import type { Moment } from '../world/evolution'
import { crest } from '../art/crest'
import { art, palette } from '../art/symbols'
import { box, type Pen } from '../render/pixels'
import type { World } from '../world/model'
import { catalog, fraction, nextStage, upcoming } from '../world/progression'
import { regionName } from '../world/regions'
import { fullDate, countLabel, spotlight } from '../ui/landmarks'

const ink = '#203543',
  deep = '#173444',
  pine = '#235453',
  jade = '#34745f'
const cream = '#fff7d4',
  gold = '#fbca5c',
  amber = '#b05d2b',
  paper = '#fff3ce'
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
  crest(world.identity, (u, v, c) => box(p, x + u * scale, y + v * scale, scale, scale, c))
}

function jewel(p: Pen, x: number, y: number, on = true) {
  for (let i = -4; i <= 4; i++) {
    const r = 4 - Math.abs(i)
    box(p, x - r, y + i, 2 * r + 1, 1, deep)
    if (r) box(p, x - r + 1, y + i, 2 * r - 1, 1, on ? (i > 0 ? '#ef9032' : gold) : '#5c8782')
  }
  if (on) box(p, x - 1, y - 2, 2, 2, cream)
}

function rule(p: Pen, y: number) {
  box(p, 6, y, 628, 5, deep)
  box(p, 6, y + 1, 628, 3, amber)
  box(p, 6, y + 1, 628, 2, gold)
}

function binding(p: Pen, h: number) {
  const w = 640
  for (let i = 0; i < 4; i++) {
    p.save()
    p.translate(i % 2 ? w : 0, i >= 2 ? h : 0)
    p.scale(i % 2 ? -1 : 1, i >= 2 ? -1 : 1)
    for (const [j, c] of [deep, deep, amber, gold, cream, amber, deep].entries()) {
      box(p, j, j, 1, h / 2, c)
      box(p, j, j, w / 2, 1, c)
    }
    box(p, 2, 2, 11, 11, deep)
    box(p, 3, 3, 9, 9, amber)
    box(p, 3, 3, 9, 2, cream)
    box(p, 3, 3, 2, 9, gold)
    jewel(p, 8, 8)
    box(p, 13, 6, 5, 3, deep)
    box(p, 6, 13, 3, 5, deep)
    p.restore()
  }
}

function symbol(p: Pen, name: 'sprout' | 'sun' | 'flame', x: number, y: number) {
  art[name].forEach((row, v) =>
    [...row].forEach((c, u) => {
      if (c !== ' ') box(p, x + u * 2, y + v * 2, 2, 2, palette[c])
    }),
  )
}

export function cardArt(p: Pen, world: World, owner: string) {
  const { progress, identity, land } = world
  const { scores, stage } = progress
  box(p, 0, 0, 640, 63, deep)
  box(p, 0, 9, 640, 51, pine)
  badge(p, world, 20, 14)
  text(p, identity.name, 66, 28, 36, deep, 'left', 310, true)
  text(p, identity.name, 66, 26, 36, cream, 'left', 310, true)
  text(p, owner, 67, 47, 14, '#e4f5d8', 'left', 344)
  text(p, stage.name, 617, 27, 31, gold, 'right', 175, true)
  text(p, regionName[land.kind], 617, 47, 13, cream, 'right', 200)
  p.font = '31px "Jersey 10", monospace'
  const end = 617 - Math.min(175, p.measureText(stage.name).width)
  for (let i = 0; i < 6; i++) jewel(p, Math.round(end) - 78 + i * 13, 25, i < stage.level)
  rule(p, 59)

  box(p, 0, 368, 640, 112, paper)
  rule(p, 366)
  const score = (x: number, name: 'sprout' | 'sun' | 'flame', n: number, label: string) => {
    symbol(p, name, x, 382)
    text(p, num(n), x + 43, 390, 33, ink, 'left', 132, true)
    text(p, label, x + 43, 411, 14, '#455653')
  }
  score(39, 'sprout', scores.total, 'Contributions')
  score(247, 'sun', scores.active, 'Active days')
  score(449, 'flame', scores.weeks, 'Active weeks')
  for (const x of [214, 424]) {
    box(p, x, 382, 2, 36, '#e6cd91')
    box(p, x + 2, 382, 1, 36, '#fffced')
  }
  const next = nextStage(progress)
  const goal = upcoming(progress)[0]
  const discovered = Object.keys(progress.earned).length
  const fill = next ? scores.growth / next.at : goal ? fraction(progress, goal) : 1
  const target = next
    ? 'Next expansion  ·  ' + next.name + ' at ' + num(next.at) + ' pts'
    : goal
      ? 'Next discovery  ·  ' + goal.name
      : 'All discoveries earned'
  box(p, 33, 430, 574, 11, ink)
  box(p, 35, 432, 570, 7, '#a58057')
  const length = Math.round(fill * 570)
  if (length > 0) {
    box(p, 35, 432, length, 7, jade)
    box(p, 35, 432, length, 3, '#76bf64')
  }
  for (let i = 1; i < 10; i++) box(p, 35 + 57 * i, 432, 1, 7, ink + '80')
  text(p, target, 33, 456, 14, ink, 'left', 380)
  text(p, discovered + ' / ' + catalog.length + ' discovered', 607, 456, 14, pine, 'right', 180)
  binding(p, 480)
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
  badge(p, world, 19, 9)
  text(p, identity.name, 62, 22, 34, cream, 'left', 340, true)
  text(p, identity.name, 62, 20, 34, deep, 'left', 340, true)
  text(p, owner, 63, 41, 14, deep, 'left', 350)
  const date = fullDate(history.at(-1)!.date)
  text(p, date, 619, 23, 30, cream, 'right', 205, true)
  text(p, date, 619, 21, 30, deep, 'right', 205, true)
  const feature = spotlight(moment)
  const caption =
    feature ||
    (step === length - 1
      ? Object.keys(world.progress.earned).length + ' / ' + catalog.length + ' discovered'
      : countLabel(scores.active, 'active day'))
  text(p, caption, 619, 41, 14, deep, 'right', 178)
  if (feature) jewel(p, Math.round(606 - Math.min(178, p.measureText(caption).width)), 40)
  // A string of brass waypoints follows the same stops as the scrubber.
  const x = 175,
    w = 290,
    done = length === 1 ? w : Math.round((w * step) / (length - 1))
  box(p, x, 360, w, 5, ink)
  box(p, x + 1, 361, w - 2, 3, '#82b5ad')
  box(p, x, 361, done, 3, gold)
  for (let i = 0; i < length; i++) {
    const u = length === 1 ? x + w : Math.round(x + (i * w) / (length - 1))
    jewel(p, u, 362, i <= step)
    if (i === step) {
      box(p, u - 1, 352, 3, 3, deep)
      box(p, u - 3, 350, 7, 3, deep)
      box(p, u - 2, 350, 5, 2, gold)
    }
  }
  text(p, stage.name, 23, 363, 30, deep, 'left', 144, true)
  text(p, countLabel(scores.growth, 'growth point'), 618, 363, 14, deep, 'right', 138)
}
