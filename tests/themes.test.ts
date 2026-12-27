import { expect, it, vi, afterEach } from 'vitest'
import { fixture, exampleHistory } from '../src/data/examples'
import { generate } from '../src/world/generate'
import { atMoment, evolution } from '../src/world/evolution'
import { crest } from '../src/art/crest'
import { art, inks, emblems } from '../src/art/symbols'
import { frames, type Sprite } from '../src/art/atlas'
import { preferredTheme, rememberTheme } from '../src/data/appearance'
import { readSnapshot, serialize } from '../src/data/history'
import { rewardName, title, district, expansion, motifs, paintedIcon } from '../src/ui/naming'
import { catalog, stages } from '../src/world/progression'
import { regions } from '../src/world/regions'
import { themes } from '../src/world/themes'

it.each(['single', 'weekly', 'legacy'] as const)(
  'keeps the same %s world and timeline in every theme',
  (id) => {
    const data = fixture(id)
    const record = exampleHistory(id, data.days)
    const original = generate(data, record)
    const story = evolution(original)
    expect(original.theme).toBe('meadow')
    for (const theme of themes) {
      const world = generate(data, record, theme)
      expect(world).toEqual({ ...original, theme })
      expect(evolution(world)).toEqual(story)
      expect(atMoment(world, story[0]).theme).toBe(theme)
      expect(atMoment(world, story.at(-1)!)).toBe(world)
    }
  },
)

afterEach(() => vi.unstubAllGlobals())

it('only saves a preference for explicit switches, and lets shared links take priority', () => {
  const saved = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key),
    setItem: (key: string, value: string) => saved.set(key, value),
  })
  expect(preferredTheme(null)).toBe('meadow')
  rememberTheme('neon')
  expect(preferredTheme('sakura')).toBe('sakura')
  expect(preferredTheme(null)).toBe('neon')
  expect(preferredTheme('unknown')).toBe('neon')
  expect(saved.size).toBe(1)
  expect(preferredTheme('meadow')).toBe('meadow')
  vi.stubGlobal('localStorage', undefined)
  expect(() => rememberTheme('neon')).not.toThrow()
  expect(preferredTheme('sakura')).toBe('sakura')
  expect(preferredTheme(null)).toBe('meadow')
})

it('restores the skin alongside the same calendar and accepts unthemed snapshots', () => {
  const current = fixture('legacy')
  const data = { ...current, history: exampleHistory('legacy', current.days) }
  for (const theme of themes) {
    expect(readSnapshot(serialize(data, theme))).toEqual({ data, theme })
  }
  const old = { ...JSON.parse(serialize(data)), generator: 4 }
  expect(readSnapshot(JSON.stringify(old))).toEqual({ data, theme: 'meadow' })
  expect(readSnapshot(JSON.stringify({ ...old, theme: '../path' }))).toEqual({
    data,
    theme: 'meadow',
  })
})

it('provides a distinct crest and a complete set of local names and colors for each theme', () => {
  const badges = new Set<string>()
  const { identity } = generate(fixture('steady'))
  for (const theme of themes) {
    const names = catalog.map((item) => rewardName(item.id, theme))
    expect(new Set(names).size).toBe(catalog.length)
    for (const { id } of catalog) {
      // Painted rewards and an orchard pin represent a group or plot.
      if (!paintedIcon(id) && id !== 'orchard')
        expect(title(motifs[id], theme)).toBe(rewardName(id, theme))
    }
    for (const label of [
      ...names,
      ...stages.map((stage) => expansion(stage, theme)),
      ...regions.map((kind) => district(kind, theme)),
      ...Object.keys(frames).map((kind) => title(kind as Sprite, theme)),
    ]) {
      expect(label).toMatch(/\S/)
    }
    const pixels = new Map<number, string>()
    crest(
      identity,
      (x, y, color) => {
        if (x < 0 || x >= 17 || y < 0 || y >= 20 || !Number.isInteger(x) || !Number.isInteger(y))
          throw new Error('Crest outside 17 × 20')
        expect(color).toMatch(/^#[a-f0-9]{6}$/i)
        pixels.set(x + y * 17, color)
      },
      theme,
    )
    expect(pixels.size).toBeGreaterThan(150)
    badges.add(JSON.stringify([...pixels]))
    const rows = Object.values(art)
      .flat()
      .concat(theme === 'meadow' ? [] : emblems[theme])
    for (const c of new Set(rows.join('').replaceAll(' ', '')))
      expect(inks[theme][c]).toMatch(/^#[a-f0-9]{6}$/i)
  }
  expect(badges.size).toBe(themes.length)
  expect(themes.map((theme) => rewardName('dragon', theme))).toEqual([
    'Sky dragon',
    'Jade dragon',
    'Mecha dragon',
  ])
})
