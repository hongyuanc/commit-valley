import { expect, it } from 'vitest'
import { sample } from '../src/data/books'
import { atMoment, evolution } from '../src/world/evolution'
import { generate } from '../src/world/generate'
import { siteHeight, skylinePlan } from '../src/world/skyline'
import { themes } from '../src/world/themes'
import { landmark } from '../src/ui/landmarks'

it('keeps one hilltop plot through the clock, dome, construction and castle', () => {
  const { data } = sample('steady')
  const world = generate(data, data.history)
  const names = new Set<string>()
  for (const moment of evolution(world).filter((m) => m.level >= 3)) {
    const w = atMoment(world, moment)
    const site = w.sites[0]
    expect(site.at).toEqual(world.land.seat)
    expect(w.props.filter((p) => p.at[0] === site.at[0] && p.at[1] === site.at[1])).toEqual([site])
    const plan = skylinePlan(w)
    if (site.kind === 'scaffold') expect(plan).toBeUndefined()
    else expect(siteHeight(w, site)).toBeGreaterThan(site.at[1] - plan!.top)
    names.add(landmark(w, site).name)
  }
  expect([...names]).toEqual([
    'Bell tower',
    'Celestial dome',
    'Castle under construction',
    'Hilltop castle',
  ])
})

it('uses the regional building alone unless the owner chooses another landmark', () => {
  for (const id of ['casual', 'weekly'] as const) {
    const { data } = sample(id)
    const world = generate(data, data.history)
    expect(skylinePlan(world)).toBeUndefined()
    for (const theme of themes) {
      const next = generate({ ...data, personal: { focal: 'belfry' } }, data.history, theme)
      expect(skylinePlan(next)?.choice).toBe('belfry')
      expect(next.sites).toEqual(world.sites)
      expect(next.progress).toEqual(world.progress)
    }
  }
})

it.each(['cathedral', 'spires'] as const)(
  'staggers the %s towers behind and in front of the central roof',
  (focal) => {
    const { data } = sample('busy')
    for (const theme of themes) {
      // The daily example earns the cathedral. Only spires are a selectable override.
      const personal = focal === 'spires' ? { focal } : undefined
      const world = generate({ ...data, personal }, data.history, theme)
      const plan = skylinePlan(world)!
      expect(plan.choice).toBe(focal)
      const [back, front] = plan.turrets!
      expect(back.dx).toBeGreaterThan(0)
      expect(front.dx).toBeLessThan(0)
      expect(plan.top).toBeLessThan(back.top)
      expect(back.top).toBeLessThan(front.top)
      expect(siteHeight(world, world.sites[0])).toBeGreaterThan(world.land.seat[1] - plan.top)
    }
  },
)
