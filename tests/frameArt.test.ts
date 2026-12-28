import { expect, it } from 'vitest'
import { fixture } from '../src/data/examples'
import { connection } from '../src/export/frameArt'
import { fullDate } from '../src/ui/landmarks'
import { evolution } from '../src/world/evolution'
import { generate } from '../src/world/generate'

it('keeps replay captions tied to activity and leaves the final scene to the owner', () => {
  const world = generate({ ...fixture('steady'), personal: { name: 'Maple Falls' } })
  const moments = evolution(world)
  const cottage = moments.find((m) => m.highlight === 'cottage')!
  expect(connection(world, cottage, false)).toEqual([
    fullDate(world.progress.earned.cottage!),
    'First cottage after 5 active days',
  ])
  const castle = moments.find((m) => m.highlight === 'castle')!
  expect(connection(world, castle, false)).toEqual([
    fullDate(world.progress.earned.castle!),
    'Hilltop castle',
  ])
  expect(connection(world, moments.at(-1)!, true)).toEqual(['Maple Falls', ''])
})

it('dates a landmark by the day it was earned even when several days share a frame', () => {
  const world = generate(fixture('steady'), undefined, 'sakura')
  const later = evolution(world).at(-1)!
  const date = world.progress.earned.bridge!
  expect(later.date > date).toBe(true)
  expect(connection(world, { ...later, highlight: 'bridge' }, false)).toEqual([
    fullDate(date),
    'Cedar bridge after 3 active weeks',
  ])
})
