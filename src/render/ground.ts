import { escarpment, groundColors, terrainTone, horizon } from './wilds'
import { regionalGrass, snow, highGrove, spring } from './regions'
import { bulkhead, cables, conduit, deckPlate } from './industry'
import { season } from '../world/season'
import { abutment } from './bridges'
import { town } from './town'
import { colorsFor } from './colors'
import { streets } from './walks'
import { bank, onLand, dry } from '../world/land'
import { WIDTH, type Land, type World, type Point } from '../world/model'
import { grain, hash, noise, random } from '../world/random'
import { box, oval, surface, type Pen } from './pixels'
import type { Plot } from './plots'
import { retain } from './retaining'
import { yard } from './footing'
import { courtyards } from './courtyards'
import { clearing, garden } from './gardens'
import { granite, terrace } from './terrace'
import { drawFarm, pier, scarecrow } from './timber'

const shale = ['#493849', '#624052', '#804b4b', '#9b5846', '#b66c47', '#d98b4f', '#eba751']
const basalt = ['#4f3b53', '#654762', '#845668', '#9e6a69', '#bb8574', '#dea37b', '#ffc18c']
const dirt = ['#c58448', '#de9e52', '#f0b863', '#ffce7c', '#ffdc8f']

function cliff(p: Pen, world: World, x: number) {
  const {
    region: seed,
    land: { south, depth },
  } = world
  if (world.theme === 'neon') return bulkhead(p, x, south[x], depth[x], seed)
  const stone = world.theme === 'sakura' ? basalt : world.land.kind === 'mountain' ? granite : shale
  const y = south[x]
  const angle = (south[x + 5] || y) - (south[x - 5] || y)
  const light = angle > 1 ? 1 : 0
  if (world.biome !== 'vale') return escarpment(p, world.biome, x, y, depth[x], seed, light)
  const column = Math.floor(noise(x / 5, 2, seed) * 3)
  const turf = Math.floor(2 + noise(x / 4, 4, seed) * 4)
  const length = depth[x]
  for (let n = 1; n <= length; n++) {
    const fault = grain(Math.floor(x / 3), Math.floor((y + n) / 6), seed)
    const shadow = n / length
    const level = Math.min(
      6,
      Math.max(0, Math.floor(3 + column + light - shadow * 3 + (fault - 0.5) * 1.6)),
    )
    let color = stone[level]
    if (n >= length - 1) color = stone[0]
    else if (n <= turf) color = n === 1 ? '#77b53d' : n <= turf - 2 ? '#599237' : '#376e43'
    else if (n <= turf + 2) color = stone[2]
    else if (n === turf + 3) color = stone[4 + light]
    else if (n > length - 4 || x <= 16 || x >= 544) color = stone[1]
    box(p, x, y + n, 1, 1, color)
  }
}

function ivy(p: Pen, land: Land, seed: number) {
  const rng = random(seed + 83)
  for (let i = 0; i < 72; i++) {
    const x = rng.int(18, 542),
      y = land.south[x]
    if (!land.depth[x] || bank(land, x, y) < 2) continue
    const length = rng.int(4, land.depth[x] - 3)
    for (let a = -2; a <= 2; a++) {
      const amount = length - rng.int(0, 6) - Math.abs(a) * 3
      for (let n = 0; n < amount; n++) {
        if (rng.next() < 0.13) continue
        const tone =
          n > amount - 3 ? '#2b6648' : rng.pick(['#508837', '#5c9239', '#407842', '#3e7839'])
        box(p, x + a, y + n, 1, 2, tone)
        if (rng.next() < 0.14) box(p, x + a - 1, y + n, 2, 1, '#99c843')
      }
    }
  }
}

function waterColor(x: number, y: number, d: number, { region: seed, land, theme }: World) {
  const ripple = grain(Math.floor(x / 5), y, seed)
  if (theme === 'neon') {
    if (d > -1.5) return '#221e46'
    if (d > -3) return '#87ffff'
    if (ripple > 0.974) return '#94f6ff'
    const level = Math.floor(-d / 4 + noise(x / 10, y / 3, seed) - 0.6)
    return colorsFor(seed, theme).water[Math.min(4, Math.max(0, level))]
  }
  if (d > -1) return '#ca934b'
  if (d > -2.4) return '#f4d78d'
  if (d > -3) return '#edffcd'
  if (land.kind === 'lake' && land.pool) {
    const [cx, cy] = land.pool.at
    const v = cy - y
    const grainy = noise(x / 24, y / 4, seed)
    const shelf = -d * 0.068 + grainy * 1.9 + ripple * 0.44
    if (ripple > 0.983) return '#a4f4f1'
    if (shelf < 4.1)
      return colorsFor(seed, theme).water[Math.min(3, Math.max(0, Math.floor(shelf - 0.8)))]
    // A broken ribbon of the far ridge reflected on the sheltered shore.
    const crest = Math.abs(x - (land.peaks[0]?.[0] ?? cx)) + Math.abs(x - cx) * 0.35
    if (v > 5 + crest * 0.18 + grainy * 10 + ripple * 6) return ripple < 0.6 ? '#237caa' : '#2385b3'
    if (shelf > 6.9 && v > -8 + 8 * grainy) return '#1c89b9'
    return shelf > 5.7 ? '#1e94c3' : '#209fcc'
  }
  if (ripple > 0.94) return '#acfff0'
  const level = Math.floor(-d / 4 + noise(x / 12, y / 5, seed) - 0.6)
  return colorsFor(seed, theme).water[Math.min(4, Math.max(0, level))]
}

function waterfalls(p: Pen, { region: seed, land }: World) {
  const rng = random(seed + 803)
  if (!land.river) return
  const x0 = land.river.falls
  for (let x = x0 - 24; x <= x0 + 24; x++) {
    const y = land.south[x]
    const distance = bank(land, x, y)
    if (distance > -2) continue
    const flow = grain(Math.floor(x / 2), 8, seed)
    const end = 286 + rng.int(-9, 3) - Math.floor(Math.abs(x - x0) * 0.75)
    const c =
      distance > -3 ? '#e5ffff' : flow < 0.25 ? '#98f5ef' : flow < 0.68 ? '#57d8ee' : '#31b6dc'
    box(p, x, y - 2, 1, end - y, c)
    box(p, x, y - 3, 1, rng.int(2, 6), '#d3fff7')
    for (let v = 0; v < 3; v++)
      box(
        p,
        x,
        rng.int(y + 6, end - 3),
        1,
        rng.int(1, 6),
        rng.pick(['#e3fffa', '#9cf7fc', '#a3e8ff']),
      )
  }
  for (let j = 0; j < 26; j++) {
    const x = x0 + rng.int(-14, 14)
    oval(p, x, rng.int(279, 289), rng.int(1, 5), rng.int(1, 3), j < 10 ? '#b2f0fc' : '#eeffff')
  }
}

function meadow(p: Pen, world: World, paths: Float32Array) {
  const { land, region: seed, theme, biome } = world
  const grass =
    biome === 'vale'
      ? regionalGrass(world, colorsFor(seed, theme).grass)
      : groundColors(biome, theme)
  const alpine = land.kind === 'mountain' && !land.fire
  const neon = theme === 'neon'
  for (let x = 1; x < WIDTH - 1; x++) {
    if (!land.depth[x]) continue
    cliff(p, world, x)
    for (let y = land.north[x]; y <= land.south[x]; y++) {
      const fine = grain(x, y, seed)
      const shade =
        noise(x / 23, y / 11, seed) * 0.64 + noise(x / 7, y / 4, seed) * 0.28 + fine * 0.08
      const shore = bank(land, x, y)
      const path = paths[y * WIDTH + x] + fine * 1.15 + noise(x / 5, y / 3, seed) * 2 - 1.25
      let color =
        grass[
          biome === 'vale'
            ? Math.min(5, Math.floor(shade * 6))
            : terrainTone(biome, x, y, seed, shade)
        ]
      if (alpine && biome === 'vale') color = snow(x, y, seed, shade) ?? color
      if (y === land.north[x]) color = biome === 'vale' ? '#4c9140' : grass[0]
      if (y >= land.south[x] - 1) color = biome === 'vale' ? '#c2e554' : grass[5]
      if (path < 0.8)
        color = path > 0.1 ? '#caab53' : path > -0.65 ? dirt[1] : dirt[2 + Math.floor(shade * 3)]
      if (path < -0.7 && world.progress.stage.level >= 4) {
        const a = x + 2 * y,
          b = x - 2 * y
        const cobble = a % 6 === 0 || b % 6 === 0
        const light = grain(Math.floor(a / 6), Math.floor(b / 6), seed)
        color = cobble ? '#cda370' : light < 0.2 ? '#e4bc87' : light < 0.8 ? '#f3d199' : '#fae2ab'
      }
      if (neon) {
        color =
          path < 0.8
            ? conduit(x, y, path, world.progress.stage.level >= 4)
            : biome === 'vale'
              ? deckPlate(x, y, seed, grass)
              : color
        if (y === land.north[x]) color = '#222043'
        if (y === land.south[x]) color = '#8088ba'
      }
      if (shore < 2)
        color =
          shore > 0
            ? neon
              ? '#1b1c43'
              : biome === 'vale'
                ? '#629736'
                : grass[0]
            : waterColor(x, y, shore, world)
      box(p, x, y, 1, 1, color)
    }
  }
}

function scatter(p: Pen, world: World, paths: Float32Array) {
  const { region: seed, land } = world
  const rng = random(seed + 3)
  const { biome, theme } = world
  const local = biome !== 'vale' ? groundColors(biome, theme) : null
  const clear = (x: number, y: number) =>
    onLand(land, x, y, 1) && bank(land, x, y) > 3 && paths[y * WIDTH + x] > 0
  for (let j = 0; j < 2600; j++) {
    const x = rng.int(18, 542),
      y = rng.int(55, 243)
    if (!onLand(land, x, y, 2)) continue
    if (!clear(x, y)) {
      if (bank(land, x, y) > 3 && paths[y * WIDTH + x] < -1 && rng.next() < 0.4)
        box(p, x, y, 2, 1, rng.pick(['#e4a65f', '#ffe699']))
      continue
    }
    if (local) {
      if (j % 4 !== 0) continue
      box(p, x, y, rng.int(2, 5), 1, local[rng.pick([1, 2, 4, 5])])
      if (j % 32 !== 0) continue
      if (biome === 'dunes') {
        box(p, x - 1, y, 5, 1, '#bd6c42')
        for (let i = -1; i <= 1; i++) {
          box(p, x + i + 1, y - 2, 1, 2, '#7c7839')
          box(p, x + i * 2 + 1, y - 3 + (i ? 1 : 0), 1, 1, '#b8b742')
        }
      } else if (biome === 'frost') {
        box(p, x + 1, y - 2, 1, 3, local[5])
        box(p, x, y - 1, 3, 1, local[5])
      }
      continue
    }
    if (land.kind === 'mountain' && !land.fire && y < 131) continue
    if (j < 1600)
      box(p, x, y, rng.int(1, 4), 1, rng.pick(['#c7e860', '#b3da45', '#84c043', '#72b543']))
    else {
      box(p, x, y, 3, 1, '#7bb03d')
      box(p, x, y - 1, 1, 1, '#90c73c')
      box(p, x + 2, y - 1, 1, 2, '#5ba34a')
    }
  }
  for (let j = 0; j < (land.kind === 'river' && !land.fire ? 255 : 100); j++) {
    const x = rng.int(25, 535),
      y = rng.int(65, 233)
    const petals =
      world.theme === 'sakura'
        ? rng.pick(['#ffbadf', '#fff0ed', '#ff7992', '#ffa8b7'])
        : rng.pick(['#fff9e0', '#fff579', '#ff6873', '#fff9e0', '#ffae32', '#fda3c3'])
    for (let k = 0; k < rng.int(3, 7); k++) {
      const u = x + rng.int(-6, 6),
        v = y + rng.int(-2, 3)
      if (!clear(u, v)) continue
      box(p, u - 1, v, 3, 1, '#66a439')
      box(p, u, v - 1, 1, 2, '#418946')
      box(p, u, v - 2, rng.int(1, 2), 1, petals)
    }
  }
}

// Each dated entry casts a tiny patch of grass or a flower near its landmark.
function wildflowers(p: Pen, world: World, paths: Float32Array) {
  for (const {
    at: [x, y],
    chapter,
  } of world.sites) {
    for (const { date, count } of chapter.days) {
      const rng = random(world.region + hash(date + ':' + count))
      for (let attempt = 0; attempt < 20; attempt++) {
        const a = x + rng.int(-40, 40),
          b = y + rng.int(-10, 32)
        if (!onLand(world.land, a, b, 2) || bank(world.land, a, b) < 3 || paths[b * WIDTH + a] <= 1)
          continue
        if (world.theme === 'neon') {
          box(p, a - 1, b, 3, 1, '#2c2b4a')
          if (count)
            box(
              p,
              a,
              b - 1,
              count > 6 ? 2 : 1,
              1,
              count < 4 ? '#8dbbd0' : count < 12 ? '#4bf1ff' : count < 22 ? '#ffc56b' : '#ff7ec8',
            )
          break
        }
        box(p, a - 1, b, 3, 1, '#6aad45')
        if (count > 0) {
          const petals =
            count < 4 ? '#fffdeb' : count < 9 ? '#fff879' : count < 22 ? '#ff8c6a' : '#ff89c2'
          box(p, a, b - 1, 1, 2, '#428b42')
          box(p, a, b - 2, count < 4 ? 1 : 2, 1, petals)
          if (count > 9) box(p, a + 1, b - 3, 1, 1, '#fff4b5')
        } else box(p, a + 1, b - 1, 1, 1, '#c1e95e')
        break
      }
    }
  }
}

function reeds(p: Pen, [x, y]: Point) {
  for (const [a, b] of [
    [-2, 4],
    [0, 6],
    [2, 3],
  ]) {
    box(p, x + a, y - b, 1, b, '#37785b')
    box(p, x + a, y - b - 1, 1, 2, '#9b5e3e')
    box(p, x + a - 1, y - b + 2, 1, b - 2, '#a3c93c')
  }
}

function lilies(p: Pen, land: Land) {
  const {
    at: [x, y],
    rx,
  } = land.pool!
  const edge = x - Math.floor(rx * 0.62)
  const far = rx > 70 ? Math.floor(rx * 0.5) : 0
  for (const [u, v, r] of [
    [edge, y - 6, 3],
    [edge + 4, y - 9, 2],
    [x + 7 + far, y - 10, 2],
    [x - 8 + far, y + 11, 2],
    [x - 3 + far, y + 12, 3],
  ]) {
    if (bank(land, u, v) > -4) continue
    oval(p, u, v, r, 1, '#136d6a')
    box(p, u - r + 1, v - 1, r * 2 - 1, 1, '#b7db41')
    box(p, u - r + 1, v, r, 1, '#66b943')
    if (r === 3) {
      box(p, u - 1, v - 2, 3, 1, '#e55186')
      box(p, u - 1, v - 3, 3, 1, '#feb5bb')
      box(p, u, v - 4, 1, 2, '#fff3c9')
    }
  }
}

export function ground(world: World, plots: Plot[], sheet: HTMLCanvasElement, falls: Point[]) {
  const p = surface()
  const { grid, clear } = streets(world, plots)
  horizon(p, world)
  meadow(p, world, grid)
  if (world.theme !== 'neon') scatter(p, world, grid)
  if (world.biome === 'vale' || world.biome === 'glow') wildflowers(p, world, grid)
  courtyards(p, world, grid, clear)
  for (const lot of plots) yard(p, world, lot, grid)
  if (world.land.fire) clearing(p, world, world.land.fire)
  retain(p, world, plots)
  if (world.theme === 'neon') cables(p, world.land, world.region)
  else if (world.biome === 'vale') ivy(p, world.land, world.region)
  waterfalls(p, world)
  for (const at of falls) spring(p, world, at)
  if (world.biome === 'vale') highGrove(p, world, sheet)
  if (world.land.pool) {
    const {
      at: [x, y],
      rx,
    } = world.land.pool
    if (world.theme !== 'neon') {
      reeds(p, [x - rx + 6, y + 3])
      reeds(p, [x + rx - 3, y - 4])
      lilies(p, world.land)
    }
    if (!world.land.fire) pier(p, [x, y], rx, world.theme)
    if (world.land.fire || world.land.kind === 'lake') {
      p.save()
      p.translate(x, y)
      p.scale(-1, 1)
      pier(p, [0, 0], rx, world.theme)
      p.restore()
    }
  }
  const solid = (u: number, v: number) => dry(world.land, u, v, 1)
  for (const crossing of world.land.crossings) {
    abutment(p, crossing, world.theme, crossing.from, solid)
    abutment(p, crossing, world.theme, crossing.to, solid)
  }
  for (const { bridge, landing } of world.outposts) abutment(p, bridge, world.theme, landing, solid)
  const { harvest } = season(world.stats)
  for (const field of world.fields) drawFarm(p, field, harvest, world.theme)
  if (world.theme !== 'neon' && world.fields.length && harvest) {
    const [u, v] = world.fields[0].at
    scarecrow(p, [u + 2, v - 1])
  }
  for (const lot of plots) garden(p, world, lot, grid, clear)
  if (world.land.square) town(p, world, world.identity.dyes)
  if (!world.land.young && world.land.kind === 'mountain')
    terrace(
      p,
      world.land.seat,
      world.region,
      world.identity.dyes[1],
      world.theme,
      !!world.progress.earned.castle,
    )
  return p.canvas
}
