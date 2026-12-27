import { themes } from '../src/world/themes'
import { span } from '../src/world/bridges'
import { islets, outpostDoor, shelf } from '../src/world/islets'
import { progression } from '../src/world/progression'
import { it, expect } from 'vitest'
import { measure } from '../scripts/footprints'
import { foundations, footprints } from '../src/art/foundations'
import { supported } from '../src/world/foundations'
import { generate } from '../src/world/generate'
import { fixture } from '../src/data/examples'
import { bank, dry } from '../src/world/land'
import { terrain } from '../src/world/terrain'
import { hash, random } from '../src/world/random'
import { millDoor } from '../src/world/routes'

it('uses hard-edged sprite sheets and measures every contact at the actual scale', () => {
  for (const theme of themes) expect(measure(theme)).toEqual(footprints[theme])
})

it('rejects a dry doorway when a single corner projects over the cliff', () => {
  const land = terrain(hash('meadow:2:hill'), 40)
  const [x, y] = land.seat
  expect(supported(land, 'keep', x, y)).toBe(true)
  land.north[x + foundations.keep![0]] = y
  expect(dry(land, x, y)).toBe(true)
  expect(supported(land, 'keep', x, y)).toBe(false)
})

it('reserves the castle plot during and after construction and keeps the mill on land with paddles in the river', () => {
  const bad: number[] = []
  for (const i of [...Array.from({ length: 180 }, (_, i) => i), 199, 216, 1562, 3389]) {
    const land = terrain(hash('meadow:2:ripple-' + i), i % 364)
    for (const id of ['keep', 'scaffold'] as const)
      if (!supported(land, id, ...land.seat)) bad.push(i)
    if (land.river) {
      const [x, y] = millDoor(land)
      if (!supported(land, 'watermill', x, y) || bank(land, x + 26, y + 3) >= 0) bad.push(i)
    }
  }
  expect(bad).toEqual([])
})

it.each([7, 14, 24, 50, 145, 705, 1220, 5666])(
  'supports every skin on fixed and surveyed plots at %i contributions',
  (count) => {
    const days = fixture('busy').days
    const older = Array.from({ length: 9 }, (_, i) => ({ date: 2016 + i + '-01-01', count: 1 }))
    for (let i = 0; i < 9; i++) {
      const login = 'ripple-' + (i * 8 + count)
      const year = days.map(({ date }, j) => ({
        date,
        count: Math.floor(count / 365) + Number(j < count % 365),
      }))
      const w = generate({ days: year, login }, i % 4 === 0 ? [...older, ...year] : year)
      for (const { kind, at } of w.sites)
        expect(supported(w.land, kind, ...at), login + ' ' + kind).toBe(true)
    }
  },
)

it('slides the wider turbine building inland on the tight river bend', () => {
  const seed = hash('meadow:2:ripple-3389')
  const land = terrain(seed, random(seed + 516).int(0, 160))
  const [x, y] = millDoor(land)
  expect(supported(land, 'watermill', x + 1, y)).toBe(false)
  expect(supported(land, 'watermill', x, y)).toBe(true)
  expect(bank(land, x + 26, y + 3)).toBeLessThan(0)
})

it('sets each end of a diagonal bridge on the correct island and supports the boathouse', () => {
  const grand = progression([
    ...fixture('busy').days.map((d) => ({ ...d, date: d.date.replace('2025', '2024') })),
    ...fixture('busy').days,
  ])
  const errors: number[] = []
  for (let seed = 0; seed < 256; seed++) {
    const land = terrain(seed, seed)
    for (const isle of islets(land, grand, seed)) {
      const { bridge, landing } = isle
      const { edge, length } = span(bridge)
      const start = landing === bridge.from
      const fits = (x: number, y: number) => {
        const { z, height } = shelf(isle, seed, x)
        return Math.abs(y - z) <= height
      }
      for (const side of [-1, 0, 1]) {
        if (!dry(land, ...edge(start ? 0 : length, side), 0)) errors.push(seed)
        if (!fits(...edge(start ? length : 0, side))) errors.push(seed)
      }
      if (isle.purpose === 'harbor' || isle.purpose === 'campus') {
        const [u, v] = outpostDoor(isle)
        for (const theme of themes) {
          const [offset, ...feet] =
            footprints[theme][isle.purpose === 'campus' ? 'library' : 'harbor']!
          if (!feet.every((h, i) => fits(u + offset + i, v - h - 1))) errors.push(seed)
        }
      }
    }
  }
  expect(errors).toEqual([])
})
