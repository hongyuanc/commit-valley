import { readFileSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import { dragonFrame } from '../src/art/dragons'
import { fixture } from '../src/data/examples'
import { FPS, LOOP } from '../src/render/ambient'
import { loadArtwork, sheets } from '../src/render/artwork'
import { surface } from '../src/render/pixels'
import { makeScene } from '../src/render/scene'
import { dragonOrbit, dragonPosition } from '../src/world/discovery'
import { generate } from '../src/world/generate'
import { mooring } from '../src/world/islets'
import { WIDTH } from '../src/world/model'
import { themes } from '../src/world/themes'

// Use the live renderer's canvas and load the same artwork offline.
vi.mock('#canvas', () => import('../server/canvas'))
vi.mock('../src/render/picture', async (original) => {
  const { picture } = await original<typeof import('../src/render/picture')>()
  return {
    picture: (url: string) =>
      picture(
        url.startsWith('data:')
          ? url
          : 'data:image/png;base64,' + readFileSync('.' + url, 'base64'),
      ),
  }
})

it.each(themes)('keeps the %s dragon visible when it returns over the castle', async (theme) => {
  await loadArtwork()
  const world = generate(fixture('busy'), undefined, theme)
  const orbit = dragonOrbit(world, mooring(world))
  const scene = makeScene(world)
  const p = surface()
  const frames = Array.from({ length: FPS * LOOP }, (_, i) => dragonPosition(orbit, i / FPS))
  const i = frames.findIndex((pose) => pose.returning && Math.abs(pose.x - world.land.seat[0]) < 5)
  expect(i).toBeGreaterThanOrEqual(0)
  const { x, y, scale } = frames[i]
  const [u, v, w, h] = dragonFrame(theme, scale, i)
  const cx = world.mirrored ? WIDTH - x : x
  const top = y - 19 * scale
  const pixels = () => Buffer.from(p.getImageData(cx - w / 2, top, w, h).data)
  for (const layer of ['world', 'motion'] as const) {
    scene.draw(p, i / FPS, layer)
    const before = pixels()
    // Repainting the cel on top must leave the rendered pixels unchanged.
    p.save()
    p.translate(cx, top)
    if (!world.mirrored) p.scale(-1, 1)
    p.drawImage(sheets[theme].dragons, u, v, w, h, -w / 2, 0, w, h)
    p.restore()
    expect(pixels().equals(before), layer).toBe(true)
  }
})
