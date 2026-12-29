import { weather } from './wilds'
import { fairLights, regionalSprite } from './trades'
import { townhouse } from './townhouses'
import { doorShadows, neighbor } from './neighbors'
import { errands } from './errands'
import { caves, observatory } from './wonders'
import { shade, lamplight } from './light'
import { palm, islandFalls, cascade } from './regions'
import { flyby } from './flyby'
import { skyways } from './skyways'
import { boat } from './harbor'
import { ridge } from './ridge'
import { hilltop } from './skyline'
import { turbine } from './industry'
import { season } from '../world/season'
import { lantern } from './lanterns'
import { dragon } from './dragon'
import { dragonOrbit } from '../world/discovery'
import { mooring } from '../world/islets'
import { airship, currents, foreground } from './islets'
import { cherry, frames } from '../art/atlas'
import { sheets, sheetFor } from './artwork'
import { type Prop, type World, WIDTH, HEIGHT } from '../world/model'
import { campfire } from './hearth'
import { waterwheel } from './waterwheel'
import { ground } from './ground'
import { plotsFor, type Plot } from './plots'
import { footing, trim } from './footing'
import { localAtlas } from './colors'
import { flags, pennants, standard } from './pennants'
import { box, type Pen } from './pixels'
import { shadow } from './shadows'
import { frontRail, drawBridge } from './bridges'
import { deck } from '../world/bridges'
import { fireflies, petals, birds, water, smoke, sails, LOOP } from './ambient'
import { bunting } from './town'
import { grazing } from './pasture'
import { travelers, villager, crossings } from './villagers'

function sprite(
  p: Pen,
  sheet: HTMLCanvasElement,
  world: World,
  prop: Prop,
  t: number | null,
  mask: boolean,
  lot?: Plot,
  fronds?: HTMLCanvasElement,
  regional?: HTMLCanvasElement,
) {
  const { identity, theme } = world
  const {
    kind,
    at: [x, y],
    flip,
  } = prop
  const blossom =
    theme === 'sakura' &&
    !prop.chapter &&
    (kind === 'oak' || kind === 'fir') &&
    (x + 2 * y) % 4 !== 0
  const [sx, sy, w, h] = blossom ? cherry[kind] : frames[kind]
  if (flip) {
    p.save()
    p.translate(x, y)
    p.scale(-1, 1)
  }
  if (mask) p.globalCompositeOperation = 'destination-out'
  const image = sheetFor(kind, theme)
  const house =
    regional ??
    townhouse(
      kind,
      theme,
      world.region,
      world.mirrored,
      world.land.kind === 'town' && !world.land.fire,
    )
  if (
    !regional &&
    fronds &&
    !prop.chapter &&
    !prop.reward &&
    ['fir', 'spruce', 'oak', 'poplar'].includes(kind)
  ) {
    p.drawImage(fronds, (flip ? 0 : x) - 18, (flip ? 0 : y) - 38)
  } else if (house) {
    p.drawImage(house, (flip ? 0 : x) - Math.floor(w / 2), (flip ? 0 : y) - h)
  } else
    p.drawImage(
      image === sheets[theme].village ? sheet : image,
      sx,
      sy,
      w,
      h,
      (flip ? 0 : x) - Math.floor(w / 2),
      (flip ? 0 : y) - h,
      w,
      h,
    )
  if (lot) trim(p, world, lot)
  if (mask) p.globalCompositeOperation = 'source-over'
  if (theme === 'meadow' && flags[kind] && t !== null)
    pennants(p, flags[kind], x - Math.floor(w / 2), y - h, identity, t)
  if (flip) p.restore()
  if (t === null) return
  if (kind === 'market' && regional) fairLights(p, world, x, y, t)
  if (
    theme === 'sakura' &&
    (blossom || kind === 'blossom' || kind === 'worldTree' || kind === 'treehouse')
  )
    petals(p, x, y, w, h, t)
  if (
    !regional &&
    theme === 'neon' &&
    (kind === 'tower' || kind === 'poplar' || kind === 'chapel')
  ) {
    const [dx, height] = kind === 'tower' ? [2, 47] : kind === 'poplar' ? [-3, 21] : [0, 55]
    if (Math.sin(Math.PI * t + x) > 0.42) {
      const a = x + (flip ? -dx - 1 : dx)
      box(p, a - 2, y - height - 1, 5, 5, '#f447a535')
      box(p, a, y - height, 1, 2, '#ffb3cc')
    }
  }
  if (kind === 'watermill') {
    if (theme === 'neon') turbine(p, x + 20, y - 7, t, true)
    else waterwheel(p, x + 20, y - 7, t)
  }
  if (kind === 'mill') {
    if (theme === 'neon') turbine(p, x - 1, y - 46, t)
    else sails(p, [x - 6, y - 35], t)
  }
}

export type Scene = ReturnType<typeof makeScene>

export function makeScene(world: World) {
  const { identity, theme } = world
  const sheet = localAtlas(
    sheets[theme].village,
    world.region,
    theme,
    world.land.kind === 'town' && !world.land.fire && theme === 'meadow',
  )
  const falls = islandFalls(world)
  const fronds = falls.length ? palm(theme) : undefined
  const { lanterns } = season(world.stats)
  const plots = plotsFor(world)
  const bySite = new Map<Prop, Plot>(plots.map((lot) => [lot.prop, lot]))
  const skyline = hilltop(world, bySite.get(world.sites[0]))
  const backdrop = ridge(world)
  const base = ground(world, plots, sheet, falls)
  const front = foreground(world)
  const lifts = skyways(world)
  const standards = world.land.kind === 'mountain' && world.wonders.some((w) => w.id === 'skyport')
  const dock = world.progress.earned.airship ? mooring(world) : null
  const orbit = world.progress.earned.dragon ? dragonOrbit(world, dock) : null
  const hollow = caves(world)
  const shrine = observatory(world, dock)
  const pen = base.getContext('2d')!
  doorShadows(pen, world)
  const { pool, kind } = world.land
  for (const prop of world.props) {
    if (kind === 'lake' && prop === backdrop?.prop) continue
    shadow(pen, prop, world.mirrored, theme, bySite.get(prop))
  }
  for (const lot of plots) footing(pen, world, lot)
  const rails = world.land.crossings.map((crossing) => {
    drawBridge(
      pen,
      crossing,
      theme,
      crossing.style === 'rope',
      world.land.young ? undefined : identity,
    )
    const depth = Math.max(crossing.from[1], crossing.to[1], deck(crossing, 0.5)[1]) + 8
    return { depth, crossing }
  })
  const items = [
    ...world.props.map((prop) => ({
      depth: prop.at[1],
      prop,
      lot: bySite.get(prop),
      regional: regionalSprite(world, prop, bySite.get(prop)),
    })),
    ...rails,
    ...world.neighbors.map((building) => ({ depth: building.at[1], building })),
    ...errands(world, plots).map(({ y, paint }) => ({ depth: y, paint })),
  ]
  // Sort the mast in front of the northern shore.
  if (kind === 'lake' && pool && pool.rx > 70) {
    items.push({
      depth: pool.at[1],
      paint: (p, t) => boat(p, pool.at, identity, (t * 2 * Math.PI) / LOOP, theme, pool.rx),
    })
  }
  items.sort((a, b) => a.depth - b.depth)

  // Splitting the scene for SVG preserves the same draw order. In the motion
  // pass the landscape and buildings only mask the moving pixels behind them.
  function draw(
    p: Pen,
    seconds: number,
    layer: 'world' | 'landscape' | 'motion' = 'world',
    flight = 0,
  ) {
    const t = layer === 'landscape' ? null : seconds % LOOP
    const mask = layer === 'motion'
    p.save()
    p.imageSmoothingEnabled = false
    p.clearRect(0, 0, WIDTH, HEIGHT)
    if (world.mirrored) {
      p.translate(WIDTH, 0)
      p.scale(-1, 1)
    }
    const pose = t !== null && orbit ? flyby(orbit, t, flight, dock) : undefined
    if (t !== null) birds(p, t, theme, pose)
    lifts?.(p, t, mask)
    if (t !== null) {
      shrine?.(p, t)
      if (dock) airship(p, dock, t, theme)
    }
    if (mask) p.globalCompositeOperation = 'destination-out'
    p.drawImage(base, 0, 0)
    if (mask) p.globalCompositeOperation = 'source-over'
    if (t !== null) {
      water(p, world, t)
      for (const at of falls) cascade(p, world, at, t)
      grazing(p, world.flock, t, theme)
      if (world.land.fire) campfire(p, world.land.fire, t, theme)
    }
    const people = t === null ? [] : travelers(world, t)
    let next = 0
    for (const item of items) {
      while (next < people.length && people[next].y < item.depth)
        villager(p, people[next++], theme, world.biome)
      if ('paint' in item) {
        if (t !== null) item.paint(p, t)
        continue
      }
      if ('building' in item) {
        if (mask) p.globalCompositeOperation = 'destination-out'
        neighbor(p, world, item.building)
        if (mask) p.globalCompositeOperation = 'source-over'
        continue
      }
      if ('crossing' in item) {
        if (mask) p.globalCompositeOperation = 'destination-out'
        frontRail(p, item.crossing, theme)
        if (mask) p.globalCompositeOperation = 'source-over'
        continue
      }
      const { prop } = item
      const landmark = prop === world.sites[0] ? skyline : undefined
      if (standards && prop === world.sites[0] && t !== null) {
        const [x, y] = prop.at
        for (const side of [-1, 1]) standard(p, x + 41 * side, y - 11, identity, t, theme)
      }
      if (prop === backdrop?.prop) backdrop.draw(p, t, mask)
      else if (landmark) landmark(p, t, mask)
      else sprite(p, sheet, world, prop, t, mask, item.lot, fronds, item.regional)
      if (
        t !== null &&
        prop === world.sites[0] &&
        !landmark &&
        (theme !== 'meadow' || !flags[prop.kind])
      ) {
        const [x, y] = prop.at
        standard(
          p,
          x - Math.floor(frames[prop.kind][2] / 2) + (prop.kind === 'tent' ? -6 : 2),
          y,
          identity,
          t,
          theme,
        )
      }
      if (t !== null && !landmark) {
        if (lanterns || world.personal?.light === 'night') lantern(p, prop, t, theme)
        if (!item.regional) smoke(p, prop, t, theme)
      }
    }
    while (next < people.length) villager(p, people[next++], theme, world.biome)
    if (world.land.square && t !== null) bunting(p, world.land.square, t, identity.dyes, theme)
    hollow?.(p, t, mask)
    if (front) {
      if (mask) p.globalCompositeOperation = 'destination-out'
      p.drawImage(front, 0, 0)
      if (mask) p.globalCompositeOperation = 'source-over'
      if (t !== null) currents(p, world.outposts, t)
    }
    if (t !== null) {
      crossings(p, world, t, mask)
      fireflies(p, world, t)
      weather(p, world, t / LOOP)
    }
    // The return leg reverses the sprite, but still flies above the skyline.
    if (t !== null && orbit && pose) {
      p.globalCompositeOperation = 'source-over'
      dragon(p, orbit, t, pose, theme, flight, dock)
    }
    shade(p, world.personal?.light)
    if (t !== null) lamplight(p, world, plots, t)
    p.restore()
  }
  // The sky stays fixed throughout Evolution. Leave the airship its own
  // side of the image even when the valley is reflected.
  const rightSun = !!dock && dock.at[0] < WIDTH / 2 !== world.mirrored
  return { world, draw, rightSun }
}
