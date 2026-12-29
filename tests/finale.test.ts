import { expect, it } from 'vitest'
import { fixture } from '../src/data/examples'
import { generate } from '../src/world/generate'
import { dragonOrbit, dragonPosition, airshipPosition } from '../src/world/discovery'
import { mooring, skyIslands } from '../src/world/islets'
import { FPS, LOOP } from '../src/render/ambient'
import { flightFrames, flyby } from '../src/render/flyby'
import { lift } from '../src/export/finale'
import { HEIGHT, WIDTH } from '../src/world/model'
import { evolution } from '../src/world/evolution'
import { timeline } from '../src/export/timeline'

it.each(['busy', 'steady', 'weekly'] as const)(
  'gives the %s dragon a visible, evenly timed flight back to its cover position',
  (example) => {
    const world = generate(fixture(example))
    const dock = world.progress.earned.airship ? mooring(world) : null
    const orbit = dragonOrbit(world, dock)
    const start = timeline(evolution(world).length).stops.at(-1)!
    const home = dragonPosition(orbit, 0)
    for (const stride of [1, 2]) {
      const frames = []
      for (let i = start; i < LOOP * FPS; i += stride) frames.push(flyby(orbit, i / FPS, i - start))
      frames.push(home)
      const turn = (frames.length - 1) / 2
      const distance = frames[turn].x - home.x
      expect(Math.abs(distance)).toBeGreaterThan(WIDTH / 3)
      for (let i = 1; i < frames.length; i++) {
        const current = frames[i]
        const dx = current.x - frames[i - 1].x
        const direction = Math.sign(distance) * (i <= turn ? 1 : -1)
        expect(direction * dx).toBeGreaterThanOrEqual(0)
        expect(Math.abs(dx)).toBeLessThanOrEqual(32 * stride)
        if (dx && i !== turn && i !== frames.length - 1) expect(current.returning).toBe(dx > 0)
      }
      expect(frames[0]).toEqual(home)
      const last = frames.at(-2)!
      expect(Math.hypot(last.x - home.x, last.y - home.y)).toBeLessThan(8 * stride)
    }
  },
)

it('clears the airship on both sides and returns to the cover pose', () => {
  const cal = fixture('busy')
  const start = timeline(evolution(generate(cal)).length).stops.at(-1)!
  const sides = new Set<boolean>()
  for (let i = 0; i < 25; i++) {
    const world = generate({ ...cal, login: 'flyby-' + i })
    const seat = world.land.seat
    const dock = mooring(world)
    const islands = skyIslands(world)
    sides.add(dock.at[0] > seat[0])
    const orbit = dragonOrbit(world, dock)
    const scales = new Set<number>()
    const widths = new Set<number>()
    for (let age = 0; age <= flightFrames; age++) {
      const time = (start + age) / FPS
      const pose = flyby(orbit, time, age)
      const { x, y, scale } = pose
      const halfWidth = 'halfWidth' in pose ? pose.halfWidth : scale * 17
      expect(Number.isInteger(halfWidth)).toBe(true)
      expect(halfWidth).toBeLessThanOrEqual(17 * scale)
      widths.add(2 * halfWidth)
      const [u, v] = airshipPosition(dock, time)
      if (age === 0 || age === flightFrames) expect(pose).toEqual(dragonPosition(orbit, 0))
      expect(Math.min(WIDTH - x, x)).toBeGreaterThanOrEqual(17 * scale)
      expect(Math.min(HEIGHT - y, y)).toBeGreaterThanOrEqual(19 * scale)
      expect(Math.abs(x - u) >= dock.width / 2 + 17 * scale || y - 19 * scale >= v).toBe(true)
      if (age >= flightFrames / 2) {
        expect(y).toBeLessThan(50)
        for (const island of islands)
          expect(Math.abs(x - island.at[0])).toBeGreaterThan(island.radius + halfWidth)
      }
      scales.add(scale)
    }
    expect(scales).toEqual(new Set([1, 2, 3]))
    expect(widths.size).toBeGreaterThan(scales.size)
  }
  expect(sides.size).toBe(2)
})
it('settles the village before the end and leaves frame zero undisturbed', () => {
  for (const length of [2, 5, 10, 13]) {
    const finish = timeline(length).stops.at(-1)!
    expect(lift(-finish)).toBe(0)
    expect(lift(0)).toBe(66)
    expect(lift(143 - finish)).toBe(0)
    expect(LOOP * FPS - finish).toBeGreaterThanOrEqual(flightFrames)
  }
})
