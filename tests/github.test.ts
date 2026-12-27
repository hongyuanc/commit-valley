import { afterEach, describe, expect, it, vi } from 'vitest'
import { calendarLookup } from '../server/api'
import { fetchCalendar, readPublicCalendar } from '../server/github'
import { fixture } from '../src/data/examples'

const { days } = fixture('casual')
const contributionDays = days.map(({ date, count }) => ({ date, contributionCount: count }))
const graph = {
  data: {
    user: { contributionsCollection: { contributionCalendar: { weeks: [{ contributionDays }] } } },
  },
}
function mockFetch() {
  const fn = vi.fn<typeof fetch>()
  vi.stubGlobal('fetch', fn)
  return fn
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('public contribution calendar', () => {
  it('pairs accessible counts by ID despite weekday grouping', () => {
    const html = `<table><tr>
      <td id="c" data-date="2025-03-03"></td>
      <td id="a" data-date="2025-03-01"></td>
      <td id="b" data-date="2025-03-02"></td>
      </tr></table>
      <tool-tip for="a">No contributions on March 1st.</tool-tip>
      <tool-tip for="b">1 contribution on March 2nd.</tool-tip>
      <tool-tip for="c">1,406 contributions on March 3rd.</tool-tip>`
    expect(readPublicCalendar(html)).toEqual([
      { date: '2025-03-03', count: 1406 },
      { date: '2025-03-01', count: 0 },
      { date: '2025-03-02', count: 1 },
    ])
  })
  it('needs no credentials and fails closed on an unknown page', async () => {
    const fn = mockFetch().mockResolvedValueOnce(new Response('<p>Unknown</p>'))
    await expect(fetchCalendar('test')).rejects.toMatchObject({ status: 502 })
    expect(fn.mock.calls[0][0]).toBe('https://github.com/users/test/contributions')
    expect(fn.mock.calls[0][1]?.headers).not.toHaveProperty('Authorization')
  })
  it('rejects invalid handles before talking to GitHub', async () => {
    const fn = mockFetch()
    await expect(calendarLookup()('alice/extra')).rejects.toMatchObject({ status: 400 })
    expect(fn).not.toHaveBeenCalled()
  })
  it.each([
    [401, 503],
    [403, 429],
    [404, 404],
    [429, 429],
    [500, 502],
  ])('handles HTTP %i', async (status, expected) => {
    mockFetch().mockResolvedValueOnce(new Response('private server error', { status }))
    await expect(fetchCalendar('test')).rejects.toMatchObject({
      status: expected,
      message: expect.not.stringContaining('private server error'),
    })
  })
  it('does not cache outages or timeouts', async () => {
    const fn = mockFetch()
      .mockRejectedValueOnce(new DOMException('timeout', 'TimeoutError'))
      .mockRejectedValueOnce(new Error('offline'))
    const lookup = calendarLookup()
    await expect(lookup('test')).rejects.toMatchObject({ status: 504 })
    await expect(lookup('test')).rejects.toMatchObject({ status: 502 })
    expect(fn).toHaveBeenCalledTimes(2)
  })
})

describe('server-side GraphQL and cache', () => {
  it('uses variables and returns only the public name and dated counts', async () => {
    const fn = mockFetch().mockResolvedValueOnce(Response.json(graph))
    const result = await fetchCalendar('Alice', 'example-only')
    const [url, request] = fn.mock.calls[0]
    expect(url).toBe('https://api.github.com/graphql')
    expect(request?.headers).toMatchObject({ Authorization: 'Bearer example-only' })
    expect(JSON.parse(request?.body as string).variables).toEqual({ login: 'Alice' })
    expect(result).toEqual({ login: 'alice', days })
  })
  it.each([
    ['NOT_FOUND', 404],
    ['RATE_LIMITED', 429],
    ['OTHER', 502],
  ] as const)('handles GraphQL %s', async (type, status) => {
    mockFetch().mockResolvedValueOnce(Response.json({ errors: [{ type }] }))
    await expect(fetchCalendar('alice', 'example-only')).rejects.toMatchObject({ status })
  })
  it('coalesces duplicate lookups, caches successes and refreshes stale data', async () => {
    vi.useFakeTimers()
    const fn = mockFetch().mockImplementation(async () => Response.json(graph))
    const lookup = calendarLookup('example-only')
    const [a, b] = await Promise.all([lookup('Alice'), lookup('alice')])
    expect(a).toEqual(b)
    await lookup('alice')
    expect(fn).toHaveBeenCalledOnce()
    vi.advanceTimersByTime(16 * 60 * 1000)
    await lookup('alice')
    expect(fn).toHaveBeenCalledTimes(2)
  })
})
