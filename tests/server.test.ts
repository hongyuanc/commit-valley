import { IncomingMessage, ServerResponse } from 'node:http'
import { Socket } from 'node:net'
import { afterEach, expect, it, vi } from 'vitest'
import calendarEndpoint from '../api/calendar'
import { middleware } from '../server/api'
import { fixture } from '../src/data/examples'

afterEach(() => vi.unstubAllGlobals())

async function request(url: string, method = 'GET', handler = middleware('test-only-marker')) {
  const req = new IncomingMessage(new Socket())
  req.url = url
  req.method = method
  const res = new ServerResponse(req)
  const end = vi.spyOn(res, 'end').mockReturnValue(res)
  const next = vi.fn()
  await handler(req, res, next)
  req.destroy()
  const raw = end.mock.calls[0]?.[0]
  return { res, next, body: typeof raw === 'string' ? JSON.parse(raw) : undefined }
}

it('serves public calendars through the deployed endpoint without a token', async () => {
  const { days } = fixture('casual')
  const html = days
    .map(
      ({ date, count }, i) =>
        `<td id="day-${i}" data-date="${date}"></td><tool-tip for="day-${i}">${count} contributions on ${date}</tool-tip>`,
    )
    .join('')
  const fetcher = vi.fn().mockResolvedValue(new Response('<table><tr>' + html + '</tr></table>'))
  vi.stubGlobal('fetch', fetcher)
  const { res, body } = await request('/api/calendar?username=Alice', 'GET', calendarEndpoint)
  expect(res.statusCode).toBe(200)
  expect(body).toEqual({ login: 'alice', days })
  const [url, options] = fetcher.mock.calls[0]
  expect(url).toBe('https://github.com/users/alice/contributions')
  expect(new Headers(options.headers).has('Authorization')).toBe(false)
})

it('leaves client and asset URLs to Vite', async () => {
  const { next, body } = await request('/?example=busy')
  expect(next).toHaveBeenCalledOnce()
  expect(body).toBeUndefined()
})
it('rejects malformed names and non-GET methods before contacting GitHub', async () => {
  const fetcher = vi.fn()
  vi.stubGlobal('fetch', fetcher)
  const bad = await request('/api/calendar?username=a%2Fb')
  expect(bad.res.statusCode).toBe(400)
  expect((await request('/api/calendar')).res.statusCode).toBe(400)
  const post = await request('/api/calendar?username=alice', 'POST')
  expect(post.res.statusCode).toBe(405)
  expect(post.res.getHeader('Allow')).toBe('GET')
  expect(fetcher).not.toHaveBeenCalled()
})
it('returns only normalized days and the login, never headers or extra provider data', async () => {
  const { days } = fixture('casual')
  const contributionDays = days.map(({ date, count }) => ({
    date,
    contributionCount: count,
    other: 'private',
  }))
  const payload = {
    data: {
      user: {
        contributionsCollection: { contributionCalendar: { weeks: [{ contributionDays }] } },
      },
    },
  }
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(payload)))
  const { body, res } = await request('/api/calendar?username=Alice')
  expect(res.statusCode).toBe(200)
  expect(res.getHeader('Cache-Control')).toBe('no-store')
  expect(res.getHeader('Content-Type')).toContain('application/json')
  expect(body).toEqual({ login: 'alice', days })
})
it('turns upstream failures into safe local errors', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('test-only-marker')))
  const { body, res } = await request('/api/calendar?username=alice')
  expect(res.statusCode).toBe(502)
  expect(Object.keys(body)).toEqual(['error'])
  expect(body.error).not.toContain('test-only-marker')
})
