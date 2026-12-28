import { liveEmbed } from '../src/export/live'
import { IncomingMessage, ServerResponse } from 'node:http'
import { Socket } from 'node:net'
import { PNG } from 'pngjs'
import { afterEach, expect, it, vi } from 'vitest'
import endpoint from '../api/valley'
import { middleware } from '../server/api'
import { liveHandler } from '../server/live'
import { fixture } from '../src/data/examples'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

async function request(url: string, method = 'GET', handler = endpoint) {
  const req = new IncomingMessage(new Socket())
  req.method = method
  req.url = url
  const res = new ServerResponse(req)
  const write = vi.spyOn(res, 'write').mockReturnValue(true)
  const end = vi.spyOn(res, 'end').mockReturnValue(res)
  await handler(req, res)
  req.destroy()
  const tail = end.mock.calls[0]?.[0] as Buffer | undefined
  const chunks = write.mock.calls.map(([bytes]) => bytes as Uint8Array)
  return {
    res,
    streamed: chunks.length > 0,
    bytes: chunks.length ? Buffer.concat([...chunks, tail!]) : tail,
  }
}

function graph(count: number) {
  const { days } = fixture('new')
  const html = days
    .map(
      ({ date }, i) =>
        `<td id="d${i}" data-date="${date}"></td><tool-tip for="d${i}">${count} contributions on ${date}</tool-tip>`,
    )
    .join('')
  return new Response('<table><tr>' + html + '</tr></table>')
}

const url = '/api/valley?username=Alice'

it('rejects invalid parameters and methods without fetching or rendering', async () => {
  const fetcher = vi.fn()
  vi.stubGlobal('fetch', fetcher)
  for (const bad of [
    '/api/valley',
    url + '%2Ftest',
    url + '&username=alice',
    url + '&year=2024',
    url + '&theme=unknown',
    url + '&style=constructor',
    url + '&format=svg',
    url + '&theme=neon&theme=neon',
    url + '&name=Home',
  ]) {
    const { res } = await request(bad)
    expect(res.statusCode).toBe(400)
    expect(res.getHeader('Cache-Control')).toBe('no-store')
  }
  const { res } = await request(url, 'POST')
  expect(res.statusCode).toBe(405)
  expect(res.getHeader('Allow')).toBe('GET, HEAD')
  expect(fetcher).not.toHaveBeenCalled()
})

it('coalesces public lookups and updates the same image after an hour, even on a token-enabled server', async () => {
  const fetcher = vi.fn().mockResolvedValueOnce(graph(0)).mockResolvedValueOnce(graph(3))
  vi.stubGlobal('fetch', fetcher)
  const local = middleware('test-only-marker')
  const get = (method = 'GET') =>
    request(url + '&format=png&style=card&theme=neon', method, async (req, res) => {
      await local(req, res, vi.fn())
    })
  const clock = vi.spyOn(Date, 'now').mockReturnValue(1000000)
  const [first, second] = await Promise.all([get(), get()])
  expect(first.bytes).toBe(second.bytes)
  expect(first.res.statusCode).toBe(200)
  expect(first.res.getHeader('Content-Type')).toBe('image/png')
  expect(first.res.getHeader('Cache-Control')).toBe('no-cache')
  expect(first.res.getHeader('Vercel-CDN-Cache-Control')).toContain('s-maxage=3600')
  const png = PNG.sync.read(first.bytes!)
  expect([png.width, png.height]).toEqual([1280, 960])
  clock.mockReturnValue(4599000)
  const head = await get('HEAD')
  expect(head.res.getHeader('Vercel-CDN-Cache-Control')).toContain('s-maxage=1,')
  expect(head.res.getHeader('Content-Length')).toBe(first.bytes?.length)
  expect(head.bytes).toBeUndefined()
  expect(fetcher).toHaveBeenCalledOnce()
  const [source, { headers }] = fetcher.mock.calls[0]
  expect(source).toBe('https://github.com/users/alice/contributions')
  expect(new Headers(headers).has('Authorization')).toBe(false)
  clock.mockReturnValue(4600000)
  const refreshed = await get()
  expect(fetcher).toHaveBeenCalledTimes(2)
  expect(refreshed.bytes?.equals(first.bytes!)).toBe(false)
}, 15000)

it('serves a real looping GIF by default, isolating variants and retrying failed lookups', async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 404 }))
    .mockResolvedValueOnce(graph(0))
    .mockResolvedValueOnce(graph(0))
  vi.stubGlobal('fetch', fetcher)
  const handler = liveHandler()
  const failed = await request(url, 'GET', handler)
  expect(failed.res.statusCode).toBe(404)
  expect(failed.res.getHeader('Cache-Control')).toBe('no-store')
  expect(failed.bytes).toBeUndefined()
  const { res, bytes, streamed } = await request(url, 'GET', handler)
  expect(streamed).toBe(true)
  const cached = await request(url, 'GET', handler)
  expect(cached.streamed).toBe(false)
  expect(cached.bytes?.equals(bytes!)).toBe(true)
  expect(bytes?.at(-1)).toBe(0x3b)
  expect(res.getHeader('Content-Type')).toBe('image/gif')
  expect(bytes?.subarray(0, 6).toString()).toBe('GIF89a')
  expect(bytes?.includes('NETSCAPE2.0')).toBe(true)
  expect([bytes?.readUInt16LE(6), bytes?.readUInt16LE(8)]).toEqual([1280, 768])
  expect(bytes?.length).toBeLessThan(4500000)
  const variant = await request(url + '&theme=sakura&style=world&format=png', 'GET', handler)
  expect(variant.res.getHeader('Content-Type')).toBe('image/png')
  expect(PNG.sync.read(variant.bytes!).height).toBe(720)
  expect(fetcher).toHaveBeenCalledTimes(3)
}, 15000)

it('keeps README Markdown stable across growth, with matching public links for reduced motion', () => {
  const origin = 'https://valley.example.org'
  const gif = liveEmbed(origin, 'user-1', 'sakura', 'world', 'gif', false)
  const png = liveEmbed(origin, 'user-1', 'sakura', 'world', 'png', true)
  const pair = liveEmbed(origin, 'user-1', 'sakura', 'world', 'gif', true)
  expect(gif.path).toBe('/api/valley?username=user-1&theme=sakura&style=world&format=gif')
  expect(gif.markdown).toBe(
    `[![${gif.alt}](${origin}${gif.path})](${origin}/?user=user-1&theme=sakura)`,
  )
  expect(png.markdown).toContain(origin + png.path)
  expect(png.markdown).not.toContain('gif')
  expect(pair.markdown).toContain(`srcset="${origin}${png.path.replaceAll('&', '&amp;')}"`)
  expect(pair.markdown).toContain(`src="${origin}${gif.path.replaceAll('&', '&amp;')}"`)
  expect(pair.markdown).toContain('prefers-reduced-motion: reduce')
})
