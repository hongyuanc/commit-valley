import { expect, it } from 'vitest'
import { insertValley } from '../scripts/profile'

it.each(['\n', '\r\n'])(
  'keeps a single profile block and preserves the rest on refresh',
  (newline) => {
    const intro = '# Welcome' + newline + newline + 'Other content.' + newline
    const tail = newline + '## More projects' + newline + '![another image](./photo.jpg)'
    const first = insertValley(intro, 'First') + tail
    expect(insertValley(first, 'First')).toBe(first)
    const updated = insertValley(first, 'New\n\ncaption\n')
    expect(updated.startsWith(intro)).toBe(true)
    expect(updated.endsWith(tail)).toBe(true)
    expect(updated).toContain('New' + newline + newline + 'caption')
    expect(updated).not.toContain('First')
    expect(updated.match(/commit-valley:start/g)).toHaveLength(1)
  },
)

it('refuses to replace unmatched, reversed or repeated markers', () => {
  const start = '<!-- commit-valley:start -->'
  const end = '<!-- commit-valley:end -->'
  for (const invalid of [
    start,
    end,
    end + start,
    start + start + end,
    start + end + start + end,
    `Use ${start} and ${end}.`,
    `${start}\nsome text\n${end} suffix`,
  ])
    expect(() => insertValley(invalid, 'new')).toThrow(/markers/)
})
