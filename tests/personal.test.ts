import { it, expect } from 'vitest'
import { sample, fromGitHub } from '../src/data/books'
import { readSnapshot, serialize } from '../src/data/history'
import { atMoment, evolution } from '../src/world/evolution'
import { wonders } from '../src/world/wonders'
import { generate } from '../src/world/generate'
import { options, readPersonal } from '../src/world/personal'

it('replays a styled valley across themes without changing the earned land, sites or events', () => {
  const { data } = sample('steady')
  const original = generate(data)
  const personal = {
    name: 'Juniper Cove',
    motto: 'Small steps!',
    crest: options(original).crests[0],
    light: 'night',
    companion: 'fox',
    focal: 'spires',
  } as const
  const saved = readSnapshot(serialize({ ...data, personal }, 'neon'))
  expect(saved.data.personal).toEqual(personal)
  expect(fromGitHub(data, saved.data).personal).toEqual(personal)
  const w = generate(saved.data, saved.data.history, saved.theme)
  expect(w).toEqual({
    ...original,
    theme: 'neon',
    personal,
    identity: { ...original.identity, name: personal.name, emblem: personal.crest },
  })
  const first = atMoment(w, evolution(w)[0])
  expect(first.identity.name).toBe(personal.name)
  expect(first.personal?.light).toBe('night')
  expect(first.personal?.focal).toBeUndefined()
  expect(first.wonders).toEqual([])
})

it('rejects unearned choices and markup in portable preferences', () => {
  const { data } = sample('new')
  const personal = readPersonal({
    motto: '[a](b)<img>"&',
    name: 'Very long '.repeat(20),
    companion: 'constructor',
    title: 'The Skyfarer',
    focal: 'spires',
    crest: 'crown',
    light: 42,
    private: 'no',
  })
  expect(personal?.name?.length).toBeLessThanOrEqual(18)
  expect(personal?.motto).toBe('abimg')
  expect(personal?.companion).toBeUndefined()
  expect(personal).not.toHaveProperty('private')
  const w = generate({ ...data, personal })
  expect(w.personal?.title).toBeUndefined()
  expect(w.personal?.focal).toBeUndefined()
  expect(w.identity.emblem).toBe(generate(data).identity.emblem)
})

it.each([
  ['weekly', 'sanctum'],
  ['bursts', 'hollow'],
  ['busy', 'cathedral'],
] as const)('awards the %s discovery on the first true date', (id, key) => {
  const { history } = sample(id).data
  const event = wonders(history).find((v) => v.id === key)!
  const end = history.findIndex((d) => d.date === event.date)
  expect(wonders(history.slice(0, end))).not.toContainEqual(event)
  expect(wonders(history.slice(0, end + 1))).toContainEqual(event)
  if (key !== 'cathedral') expect(wonders(history.filter((d) => d.count))).not.toContainEqual(event)
})
it('requires a fully observed weekly pattern and rewards modest Sunday calendars', () => {
  const { days } = sample('weekly').data
  const sundays = days
    .slice(0, 84)
    .map(({ date }) => ({ date, count: Number(new Date(date).getUTCDay() === 0) }))
  expect(wonders(sundays)[0].reason).toMatch(/12 active Sundays/)
  expect(wonders(sundays.toSpliced(9, 1))).toEqual([])
  expect(wonders(sundays.with(10, { ...sundays[10], count: 1 }))).toEqual([])
})
