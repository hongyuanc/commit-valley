import { frames } from '../art/atlas'
import atlasUrl from '../art/meadow.png'
import { type Prop, type World, type Point } from '../world/model'
import { ground } from './ground'
import { box, line, oval, surface, type Pen } from './pixels'

function sails(p: Pen, [x, y]: Point, angle: number) {
  for (let i = 0; i < 4; i++) {
    const a = angle + (i * Math.PI) / 2
    const tip = (r: number, w: number): Point => [
      x + (Math.cos(a) * r - Math.sin(a) * w) * 0.94,
      y + (Math.sin(a) * r + Math.cos(a) * w),
    ]
    for (let j = 4; j <= 24; j++) {
      const edge = j > 5 ? 6 : 1
      const end = tip(j, edge)
      line(p, tip(j, -1), end, '#693339')
      line(p, tip(j, 0), tip(j, edge - 1), j === 24 || j % 6 === 0 ? '#b36a37' : '#fff3c2')
    }
    line(p, tip(0, 0), tip(24, 0), '#f7bf68')
    line(p, tip(0, -1), tip(24, -1), '#552b2e')
  }
  oval(p, x, y, 3, 3, '#532736')
  oval(p, x, y, 2, 2, '#b56532')
  box(p, x - 1, y - 1, 2, 2, '#ffdb80')
}

function sprite(p: Pen, atlas: HTMLImageElement, { kind, at: [x, y], flip }: Prop) {
  const [sx, sy, w, h] = frames[kind]
  if (flip) {
    p.save()
    p.translate(x, y)
    p.scale(-1, 1)
  }
  p.drawImage(atlas, sx, sy, w, h, (flip ? 0 : x) - Math.floor(w / 2), (flip ? 0 : y) - h, w, h)
  if (flip) p.restore()
  if (kind === 'mill') sails(p, [x - 6, y - 35], 0.84)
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

export function makeScene(world: World) {
  const target = surface()
  target.drawImage(ground(world), 0, 0)
  const props = world.props.toSorted((a, b) => a.at[1] - b.at[1])
  target.globalCompositeOperation = 'source-atop'
  for (const prop of props) shadow(target, prop)
  target.globalCompositeOperation = 'source-over'
  for (const prop of props) sprite(target, atlas, prop)
  if (!world.mirrored) return target.canvas
  const east = surface()
  east.translate(target.canvas.width, 0)
  east.scale(-1, 1)
  east.drawImage(target.canvas, 0, 0)
  return east.canvas
}
