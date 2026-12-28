import { expect, it } from 'vitest'
import { publicOrigin } from '../server/origin'
import { examples, fixture } from '../src/data/examples'
import { sample } from '../src/data/books'
import { generate } from '../src/world/generate'
import { themes } from '../src/world/themes'
import { choices, embed } from '../src/export/format'
import type { Style } from '../src/export/film'
import { growLink, milestone, profile, repository } from '../src/export/profile'

const origin = 'https://valley.example.org'

it('only names a weekly habit when the calendar proves it', () => {
  const cal = fixture('weekly')
  const friday = generate(cal)
  expect(milestone(friday)).toContain('one GitHub contribution every Friday for 52 weeks')
  expect(milestone({ ...friday, theme: 'sakura' })).toContain('jade dragon')
  expect(milestone({ ...friday, theme: 'neon' })).toContain('mecha dragon')
  cal.days.find((d) => d.count)!.count++
  expect(milestone(generate(cal))).toContain('40 active weeks')
  expect(milestone(generate(cal))).not.toContain('Friday')
  cal.days.find((d) => d.count)!.count = 0
  cal.days[1].count = 1
  expect(milestone(generate(cal))).not.toContain('Friday')
})

it('celebrates a quiet year without a fictional unlock or a contribution score', () => {
  const cal = fixture('new')
  expect(milestone(generate(cal))).toContain('One more active day')
  cal.days.forEach((d) => (d.count = 0))
  expect(milestone(generate(cal))).toContain('cat by the pond')
  expect(milestone(generate(cal, cal.days, 'neon'))).toContain('reactor')
})

it.each(examples)('shares the actual story from $name with every style and theme', ({ id }) => {
  const { data } = sample(id)
  const world = generate(data, data.history)
  for (const theme of themes) {
    const variant = { ...world, theme }
    const story = profile(variant, 'example', origin)
    expect(story.alt).toContain(
      world.progress.scores.total.toLocaleString('en-US') + ' GitHub contribution',
    )
    expect(story.alt).toContain(
      world.progress.scores.active.toLocaleString('en-US') + ' active day',
    )
    expect(story.caption).toMatch(/^Fictional example · .*GitHub/)
    expect(story.caption).not.toMatch(/undefined|NaN/)
    expect(profile(variant, 'file', origin).caption).toMatch(/^Imported calendar/)
    expect(profile(variant, 'github', origin).caption).toBe(milestone(variant))
    for (const style of Object.keys(choices) as Style[]) {
      for (const format of choices[style]) {
        for (const pair of [false, true]) {
          const { markdown } = embed(format, style, pair, theme, story)
          if (pair && format !== 'png') {
            expect(markdown).toContain(`<a href="${origin}/?grow=1&amp;theme=${theme}">\n<picture>`)
            expect(markdown).toContain('</picture>\n</a>')
          } else {
            expect(markdown.startsWith('[![')).toBe(true)
            expect(markdown).toContain(')](' + story.href + ')')
          }
          expect(markdown).toContain('\n\n' + story.caption + '\n\n')
          expect(markdown).toContain(
            '[Grow yours with Commit Valley](' + origin + '/?grow=1&theme=' + theme + ')',
          )
          expect(markdown).not.toContain(world.login)
        }
      }
    }
  }
})

it('keeps the picture independent of the private setup link', () => {
  const world = generate(fixture('busy'))
  const story = profile(world, 'github', '')
  expect(story.caption).toContain('A 60-day streak built the cathedral on the hill.')
  const custom = generate({ ...fixture('busy'), personal: { focal: 'belfry' } })
  expect(milestone(custom)).toContain('My airship took flight on Sep 8, 2025.')
  expect(embed('gif', 'world', true, 'meadow', story).markdown).toMatch(/^<picture>/)
  expect(embed('gif', 'world', false, 'meadow', story).markdown).toMatch(/^!\[/)
})

it('keeps local addresses, credentials and user data out of invitations', () => {
  expect(publicOrigin()).toBe('')
  expect(publicOrigin(origin + '/')).toBe(origin)
  expect(growLink('meadow', '')).toBe(repository + '#grow-your-first-valley')
  for (const value of [
    'http://localhost:5173',
    'https://127.0.0.1',
    'https://localhost',
    'https://a.localhost',
    origin + '/?user=alice',
    origin + '#home',
    origin + '/x',
    origin + '/\\bad',
    'https://user@example.org',
    'javascript:alert(1)',
  ]) {
    expect(() => publicOrigin(value)).toThrow()
  }
})
