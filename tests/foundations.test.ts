import { it, expect } from 'vitest'
import { measure } from '../scripts/footprints'
import { foundations } from '../src/art/foundations'
import { supported } from '../src/world/foundations'
import { generate } from '../src/world/generate'
import { fixture } from '../src/data/examples'
import { bank, dry } from '../src/world/land'
import { terrain } from '../src/world/terrain'
import { hash } from '../src/world/random'
import { millDoor } from '../src/world/routes'

it('uses hard-edged sprite sheets and measures every contact at the actual scale', () => {
  expect(measure()).toEqual(foundations)
})

it('rejects a dry doorway when a single corner projects over the cliff', () => {
  const land = terrain(hash('meadow:2:hill'), 40)
  const [x, y] = land.seat
  expect(supported(land, 'keep', x, y)).toBe(true)
  land.north[x + foundations.keep![0]] = y
  expect(dry(land, x, y)).toBe(true)
  expect(supported(land, 'keep', x, y)).toBe(false)
})

it('reserves both hilltop upgrades and keeps the mill on land with paddles in the river', () => {
  const bad: number[] = []
  for (const i of [...Array.from({ length: 180 }, (_, i) => i), 199, 216, 1562]) {
    const land = terrain(hash('meadow:2:ripple-' + i), i % 364)
    for (const id of ['keep', 'citadel'] as const)
      if (!supported(land, id, ...land.seat)) bad.push(i)
    if (land.river) {
      const [x, y] = millDoor(land.river)
      if (!supported(land, 'watermill', x, y) || bank(land, x + 26, y + 3) >= 0) bad.push(i)
    }
  }
  expect(bad).toEqual([])
})

it('grounds the whole footprint of every fixed and surveyed building, including the smallest shelves', () => {
  const days = fixture('busy').days
  const older = Array.from({ length: 9 }, (_, i) => ({ date: 2016 + i + '-01-01', count: 1 }))
  for (let i = 0; i < 60; i++) {
    const login = 'ripple-' + i
    const count = [7, 14, 24, 50, 145, 705, 1220, 5666][i % 8]
    const year = days.map(({ date }, j) => ({
      date,
      count: Math.floor(count / 365) + Number(j < count % 365),
    }))
    const w = generate({ days: year, login }, i % 4 === 0 ? [...older, ...year] : year)
    for (const { kind, at } of w.sites)
      expect(supported(w.land, kind, ...at), login + ' ' + kind).toBe(true)
  }
})
