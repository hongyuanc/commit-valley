import { season } from '../world/season'
import { lantern } from './lanterns'
import { dragon } from './dragon'
import { mooring } from '../world/islets'
import { airship, currents, foreground } from './islets'
import { frames } from '../art/atlas'
import { atlas, sheetFor } from './artwork'
import { type Prop, type World, WIDTH, HEIGHT } from '../world/model'
import { campfire } from './hearth'
import { waterwheel } from './waterwheel'
import { ground } from './ground'
import { localAtlas } from './colors'
import { flags, pennants, standard } from './pennants'
import { oval, type Pen } from './pixels'
import { frontRail } from './timber'
import { birds, water, smoke, sails, LOOP } from './ambient'
import { bunting } from './town'
import { grazing } from './pasture'
import { travelers, villager } from './villagers'

function sprite(
  p: Pen,
  sheet: HTMLCanvasElement,
  identity: World['identity'],
  { kind, at: [x, y], flip }: Prop,
  t: number | null,
  mask: boolean,
) {
  const [sx, sy, w, h] = frames[kind]
  if (flip) {
    p.save()
    p.translate(x, y)
    p.scale(-1, 1)
  }
  if (mask) p.globalCompositeOperation = 'destination-out'
  const image = sheetFor(kind)
  p.drawImage(
    image === atlas ? sheet : image,
    sx,
    sy,
    w,
    h,
    (flip ? 0 : x) - Math.floor(w / 2),
    (flip ? 0 : y) - h,
    w,
    h,
  )
  if (mask) p.globalCompositeOperation = 'source-over'
  if (flags[kind] && t !== null) pennants(p, flags[kind], x - Math.floor(w / 2), y - h, identity, t)
  if (flip) p.restore()
  if (kind === 'watermill' && t !== null) waterwheel(p, x + 17, y - 7, t)
  if (kind === 'mill' && t !== null) sails(p, [x - 6, y - 35], t)
}

const trees = [
  'oak',
  'blossom',
  'poplar',
  'apple',
  'ancient',
  'fir',
  'spruce',
  'pine',
  'sapling',
  'shrub',
]
function shadow(p: Pen, { kind, at: [x, y] }: Prop) {
  const [, , w, h] = frames[kind]
  const tree = trees.includes(kind)
  const r = Math.round(w * (tree ? 0.42 : 0.47))
  oval(
    p,
    x + Math.round(h * 0.23),
    y - (tree ? 1 : Math.round(w * 0.1)),
    r,
    Math.round(w * 0.2),
    '#183e534d',
  )
  oval(
    p,
    x,
    y - (tree ? 0 : Math.round(w * 0.1)),
    Math.floor(r * 0.85),
    Math.round(w * 0.14),
    '#17403460',
  )
}

export type Scene = ReturnType<typeof makeScene>

export function makeScene(world: World) {
  const sheet = localAtlas(atlas, world.region)
  const { identity } = world
  const { lanterns } = season(world.stats)
  const base = ground(world)
  const front = foreground(world)
  const dock = world.progress.earned.airship ? mooring(world) : null
  const pen = base.getContext('2d')!
  const props = world.props.toSorted((a, b) => a.at[1] - b.at[1])
  pen.globalCompositeOperation = 'source-atop'
  for (const prop of props) shadow(pen, prop)
  pen.globalCompositeOperation = 'source-over'

  // Splitting the scene for SVG preserves the same draw order. In the motion
  // pass the landscape and buildings only mask the moving pixels behind them.
  function draw(p: Pen, seconds: number, layer: 'world' | 'landscape' | 'motion' = 'world') {
    const t = layer === 'landscape' ? null : seconds % LOOP
    const mask = layer === 'motion'
    p.save()
    p.imageSmoothingEnabled = false
    p.clearRect(0, 0, WIDTH, HEIGHT)
    if (world.mirrored) {
      p.translate(WIDTH, 0)
      p.scale(-1, 1)
    }
    if (t !== null) {
      birds(p, t)
      if (dock) airship(p, dock, t)
      if (world.progress.earned.dragon) dragon(p, world.land.seat, t, true)
    }
    if (mask) p.globalCompositeOperation = 'destination-out'
    p.drawImage(base, 0, 0)
    if (mask) p.globalCompositeOperation = 'source-over'
    if (t !== null) {
      water(p, world, t)
      grazing(p, world.flock, t)
      if (world.land.fire) campfire(p, world.land.fire, t)
    }
    const people = t === null ? [] : travelers(world, t)
    let next = 0
    for (const prop of props) {
      while (next < people.length && people[next].y < prop.at[1]) villager(p, people[next++])
      sprite(p, sheet, identity, prop, t, mask)
      if (t !== null && prop === world.sites[0] && prop.kind !== 'keep') {
        const [x, y] = prop.at
        standard(p, x - Math.floor(frames[prop.kind][2] / 2) + 2, y, identity, t)
      }
      if (t !== null) {
        if (lanterns) lantern(p, prop, t)
        smoke(p, prop, t)
      }
    }
    while (next < people.length) villager(p, people[next++])
    if (world.land.square && t !== null) bunting(p, world.land.square, t, identity.dyes)
    if (mask) p.globalCompositeOperation = 'destination-out'
    for (const crossing of world.land.crossings) frontRail(p, crossing)
    if (front) {
      p.drawImage(front, 0, 0)
      if (mask) p.globalCompositeOperation = 'source-over'
      if (t !== null) currents(p, world.outposts, t)
    }
    if (t !== null && world.progress.earned.dragon) {
      p.globalCompositeOperation = 'source-over'
      dragon(p, world.land.seat, t, false)
    }
    p.restore()
  }
  return { world, draw }
}
