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
import type { Pen } from './pixels'
import { shadow } from './shadows'
import { frontRail, drawBridge } from './bridges'
import { deck } from '../world/bridges'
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
  if (kind === 'watermill' && t !== null) waterwheel(p, x + 20, y - 7, t)
  if (kind === 'mill' && t !== null) sails(p, [x - 6, y - 35], t)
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
  for (const prop of world.props) shadow(pen, prop, world.mirrored)
  const rails = world.land.crossings.map((crossing) => {
    drawBridge(pen, crossing)
    const depth = Math.max(crossing.from[1], crossing.to[1], deck(crossing, 0.5)[1]) + 8
    return { depth, crossing }
  })
  const items = [...world.props.map((prop) => ({ depth: prop.at[1], prop })), ...rails].sort(
    (a, b) => a.depth - b.depth,
  )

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
    for (const item of items) {
      while (next < people.length && people[next].y < item.depth) villager(p, people[next++])
      if ('crossing' in item) {
        if (mask) p.globalCompositeOperation = 'destination-out'
        frontRail(p, item.crossing)
        if (mask) p.globalCompositeOperation = 'source-over'
        continue
      }
      const { prop } = item
      sprite(p, sheet, identity, prop, t, mask)
      if (t !== null && prop === world.sites[0] && !flags[prop.kind]) {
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
    if (front) {
      if (mask) p.globalCompositeOperation = 'destination-out'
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
