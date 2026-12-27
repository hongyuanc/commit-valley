import { frames } from '../art/atlas'
import atlasUrl from '../art/meadow.png'
import { type Prop, type World, WIDTH, HEIGHT } from '../world/model'
import { ground } from './ground'
import { localAtlas } from './colors'
import { oval, type Pen } from './pixels'
import { rail } from './timber'
import { birds, water, smoke, sails, LOOP } from './ambient'
import { travelers, villager } from './villagers'

function sprite(
  p: Pen,
  atlas: CanvasImageSource,
  { kind, at: [x, y], flip }: Prop,
  t: number | null,
) {
  const [sx, sy, w, h] = frames[kind]
  if (flip) {
    p.save()
    p.translate(x, y)
    p.scale(-1, 1)
  }
  p.drawImage(atlas, sx, sy, w, h, (flip ? 0 : x) - Math.floor(w / 2), (flip ? 0 : y) - h, w, h)
  if (flip) p.restore()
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

export const atlas = new Image()
atlas.src = atlasUrl

export type Scene = ReturnType<typeof makeScene>

export function makeScene(world: World) {
  const sheet = localAtlas(atlas, world.region)
  const base = ground(world)
  const pen = base.getContext('2d')!
  const props = world.props.toSorted((a, b) => a.at[1] - b.at[1])
  pen.globalCompositeOperation = 'source-atop'
  for (const prop of props) shadow(pen, prop)
  pen.globalCompositeOperation = 'source-over'

  // A null clock draws the permanent landscape layer for an SVG.
  function draw(p: Pen, seconds: number | null) {
    const t = seconds === null ? null : seconds % LOOP
    p.save()
    p.imageSmoothingEnabled = false
    p.clearRect(0, 0, WIDTH, HEIGHT)
    if (world.mirrored) {
      p.translate(WIDTH, 0)
      p.scale(-1, 1)
    }
    if (t !== null) birds(p, t)
    p.drawImage(base, 0, 0)
    if (t !== null) water(p, world.land, t)
    const people = t === null ? [] : travelers(world, t)
    let next = 0
    for (const prop of props) {
      while (next < people.length && people[next].y < prop.at[1]) villager(p, people[next++])
      sprite(p, sheet, prop, t)
      if (t !== null) smoke(p, prop, t)
    }
    while (next < people.length) villager(p, people[next++])
    const [x, y] = world.land.bridge
    rail(p, [x - 20, y + 1], [x, y + 2])
    rail(p, [x, y + 2], [x + 20, y + 11])
    p.restore()
  }
  return { world, draw }
}
