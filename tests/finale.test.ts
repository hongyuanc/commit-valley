import { expect, it } from 'vitest'
import { fixture } from '../src/data/examples'
import { generate } from '../src/world/generate'
import { dragonOrbit, dragonPosition, airshipPosition } from '../src/world/discovery'
import { mooring } from '../src/world/islets'
import { FPS } from '../src/render/ambient'
import { flightFrames, flyby } from '../src/render/flyby'
import { lift } from '../src/export/finale'
import { HEIGHT, WIDTH } from '../src/world/model'
import { evolution } from '../src/world/evolution'
import { timeline } from '../src/export/timeline'

it('joins the normal orbit at both ends and clears the airship on both sides', () => {
  const cal = fixture('busy')
  const start = timeline(evolution(generate(cal)).length).stops.at(-1)!
  const sides = new Set<boolean>()
  for (let i = 0; i < 25; i++) {
    const world = generate({ ...cal, login: 'flyby-' + i })
    const seat = world.land.seat
    const dock = mooring(world)
    sides.add(dock.at[0] > seat[0])
    const orbit = dragonOrbit(world, dock)
    const scales = new Set<number>()
    const widths = new Set<number>()
    for (let age = 0; age <= flightFrames; age++) {
      const time = (start + age) / FPS
      const pose = flyby(orbit, time, age, dock)
      const { x, y, scale } = pose
      const halfWidth = 'halfWidth' in pose ? pose.halfWidth : scale * 17
      expect(Number.isInteger(halfWidth)).toBe(true)
      expect(halfWidth).toBeLessThanOrEqual(17 * scale)
      widths.add(2 * halfWidth)
      const [u, v] = airshipPosition(dock, time)
      if (age === 0 || age === flightFrames) expect(pose).toEqual(dragonPosition(orbit, time))
      expect(Math.min(WIDTH - x, x)).toBeGreaterThanOrEqual(17 * scale)
      expect(Math.min(HEIGHT - y, y)).toBeGreaterThanOrEqual(19 * scale)
      expect(Math.abs(x - u) >= dock.width / 2 + 17 * scale || y - 19 * scale >= v).toBe(true)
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
    expect(143 - finish).toBeGreaterThan(flightFrames)
  }
})
