import { skyFor } from '../render/skies'
import { loadFonts } from '#canvas'
import { place } from '../world/discovery'
import { FPS, LOOP } from '../render/ambient'
import { flightFrames } from '../render/flyby'
import { box, surface, type Pen } from '../render/pixels'
import { makeScene, type Scene } from '../render/scene'
import { atMoment, evolution, type Moment } from '../world/evolution'
import { HEIGHT, WIDTH, type World } from '../world/model'
import type { LiveFormat } from './live'
import { cardArt, evolutionArt, watermark } from './frameArt'
import { timeline } from './timeline'
import { finale, lift } from './finale'

export const styles = {
  evolution: 'Evolution',
  card: 'Adventurer Card',
  world: 'Pure World',
} as const
export type Style = keyof typeof styles
const heights = { world: 360, card: 480, evolution: 384 }
export const liveHeights = { ...heights, card: 416 }
const journeyTop = 49
export type Film = Awaited<ReturnType<typeof film>>

/** Six frames of light above a just-earned building. Stay clear of flags
 * and keep effects out of the last three seconds of the finished world. */
function discovery(p: Pen, world: World, moment: Moment, age: number, t: number) {
  if (age > 6 || age === 0) return
  if (!moment.highlight) return
  const target = place(world, moment.highlight, t)
  if (!target) return
  const {
    at: [x, y],
    width: w,
    height: h,
  } = target
  const flash = { meadow: '#f49e29', sakura: '#d73f62', neon: '#18a9ee' }[world.theme]
  const light = world.theme === 'neon' ? '#ddffff' : '#fffadc'
  const cx = 320 + (world.mirrored ? -1 : 1) * (x - WIDTH / 2)
  for (const [i, side] of [-1, 1, -1, 1].entries()) {
    const phase = age - (i % 3)
    if (phase < 1 || phase > 4) continue
    const u = Math.round(cx + side * (w * 0.48 + age + 2))
    const v = Math.round(journeyTop + y - h * (i < 2 ? 0.55 : 0.21) - age * 2)
    const s = phase === 2 || phase === 3 ? 3 : 1
    box(p, u - s, v - 1, 2 * s + 1, 3, flash)
    box(p, u - 1, v - s - 1, 3, 2 * s + 3, flash)
    box(p, u - s, v, 2 * s + 1, 1, light)
    box(p, u, v - s - 1, 1, 2 * s + 3, light)
  }
}

// Extend the open sky between the moon and the low clouds. Both edges
// keep their original pixels, including the skyline behind the stats.
function cardSky(image: CanvasImageSource) {
  const sky = surface(640, liveHeights.card)
  const extra = liveHeights.card - 360
  sky.drawImage(image, 0, 0, 640, 126, 0, 0, 640, 126)
  sky.drawImage(image, 0, 126, 640, 96, 0, 126, 640, 96 + extra)
  sky.drawImage(image, 0, 222, 640, 138, 0, 222 + extra, 640, 138)
  return sky.canvas
}

/** One native canvas composition for playback, PNG and GIF. A journey
 * composes each intermediate world on demand, once per open preview. */
export async function film(
  scene: Scene,
  style: Style,
  owner: string,
  {
    transparent = false,
    title = '',
    live,
  }: { transparent?: boolean; title?: string; live?: LiveFormat } = {},
) {
  // Cutouts are independent of both the sky and the fonts. Keep them
  // available even if a decorated presentation fails to load.
  if (transparent && style === 'world') {
    return {
      width: WIDTH,
      height: HEIGHT,
      style,
      moments: [] as Moment[],
      track: timeline(1),
      draw: (p: Pen, frame: number) => scene.draw(p, frame / FPS),
    }
  }
  const marked = live === 'gif'
  const [image] = await Promise.all([
    skyFor(scene.world.theme, 'sky', scene.world.personal?.light, scene.rightSun),
    style === 'world' && !marked ? undefined : loadFonts(),
  ])
  const width = 640,
    height = live ? liveHeights[style] : heights[style]
  const tile = surface()
  const layer = surface(width, height)
  const sky = live && style === 'card' ? cardSky(image) : image
  const skyY = style === 'card' && !live ? 8 : style === 'evolution' ? 12 : 0
  const moments = style === 'evolution' ? evolution(scene.world) : []
  const track = timeline(moments.length || 1)
  const scenes = new Map<number, Scene>()
  const origin = style === 'world' ? 29 : style === 'card' && !live ? 64 : journeyTop
  let painted = -1

  function draw(p: Pen, frame: number) {
    const step = track.at(frame)
    const moment = moments[step]
    let current = scene
    if (moment && step !== moments.length - 1) {
      current = scenes.get(step) ?? makeScene(atMoment(scene.world, moment))
      scenes.set(step, current)
    }
    const age = moments.length > 1 ? frame - track.stops[moments.length - 1] : -Infinity
    // Count down to takeoff during the replay only. The opening cover,
    // single-checkpoint replays and other export styles use the ordinary orbit.
    const flight =
      moments.length > 1 && frame >= track.stops[0]
        ? frame - (LOOP * FPS - flightFrames)
        : undefined
    current.draw(tile, frame / FPS, 'world', flight)
    if (skyY) p.drawImage(sky, 0, 0, width, 1, 0, 0, width, skyY)
    p.drawImage(sky, 0, skyY)
    if (style === 'evolution') p.drawImage(sky, 0, 359, width, 1, 0, height - skyY, width, skyY)
    p.drawImage(tile.canvas, (width - WIDTH) / 2, origin + lift(age))
    if (style === 'world' && !marked) return
    if (painted !== step) {
      layer.clearRect(0, 0, width, height)
      if (style === 'card') cardArt(layer, current.world, owner, title, !!live)
      if (style === 'evolution')
        evolutionArt(layer, current.world, owner, step, moments.length, moment, title, marked)
      if (marked) watermark(layer, current.world, style)
      painted = step
    }
    if (moment && step > 0 && step < moments.length - 1 && age <= -5)
      discovery(
        p,
        current.world,
        moment,
        frame - track.stops[step],
        (moment.highlight === 'dragon' ? (flight ?? frame) : frame) / FPS,
      )
    finale(p, current.world, age, origin)
    p.drawImage(layer.canvas, 0, 0)
  }
  return { width, height, style, moments, track, draw }
}
