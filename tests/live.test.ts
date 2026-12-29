import { liveEmbed } from '../src/export/live'
import { IncomingMessage, ServerResponse } from 'node:http'
import { Socket } from 'node:net'
import { PNG } from 'pngjs'
import { createCanvas, loadImage } from '@napi-rs/canvas'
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

// Inspect the actual encoded cover. Meadow has clear sky here, so dark
// lettering must survive palette reduction across the width of the credit.
async function creditColumns(bytes: Buffer, y: number) {
  const image = await loadImage(bytes)
  const p = createCanvas(176, 16).getContext('2d')
  p.imageSmoothingEnabled = false
  p.drawImage(image, 884, 2 * (y - 8), 352, 32, 0, 0, 176, 16)
  const { data } = p.getImageData(0, 0, 176, 16)
  const ink = new Set<number>()
  for (let i = 0; i < data.length; i += 4) if (data[i + 1] < 130) ink.add((i / 4) % 176)
  return ink.size
}

// Inspect the delays and image blocks independently. A full set of timestamps
// can still describe the same few frames repeated for twelve seconds.
function gifFrames(bytes: Buffer) {
  const paletteBytes = (flags: number) => (flags & 0x80 ? 3 * (2 << (flags & 7)) : 0)
  const delays: number[] = []
  const images = new Set<string>()
  let pos = 13 + paletteBytes(bytes[10])
  while (bytes[pos] !== 0x3b) {
    const block = bytes[pos++]
    if (block === 0x21) {
      const label = bytes[pos++]
      if (label === 0xf9) delays.push(bytes.readUInt16LE(pos + 2))
    } else if (block === 0x2c) {
      pos += 9 + paletteBytes(bytes[pos + 8]) + 1
    } else throw new Error('Unexpected GIF block')
    const start = pos
    while (bytes[pos]) pos += bytes[pos] + 1
    if (block === 0x2c) images.add(bytes.toString('latin1', start, pos))
    pos++
  }
  return { delays, images }
}

it('rejects invalid parameters and methods without fetching or rendering', async () => {
  const fetcher = vi.fn()
  vi.stubGlobal('fetch', fetcher)
  for (const bad of [
    '/api/valley',
    url + '%2Ftest',
    url + '&username=alice',
    url + '&year=2024',
    url + '&theme=unknown',
    url + '&biome=constructor',
    url + '&biome=dunes&biome=frost',
    url + '&style=constructor',
    url + '&format=svg',
    url + '&fps=0',
    url + '&fps=24',
    url + '&fps=6&fps=12',
    url + '&format=png&fps=6',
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
  expect([png.width, png.height]).toEqual([1280, 832])
  // The skyline continues behind the stats. A flat footer would leave
  // this strip between the two figures a single color.
  const sky = new Set<number>()
  for (let y = 740; y < 830; y += 2) sky.add(png.data.readUInt32BE((y * png.width + 940) * 4))
  expect(sky.size).toBeGreaterThan(10)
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
  const cached = await request(url + '&fps=12', 'GET', handler)
  expect(cached.streamed).toBe(false)
  expect(cached.bytes?.equals(bytes!)).toBe(true)
  expect(bytes?.at(-1)).toBe(0x3b)
  expect(res.getHeader('Content-Type')).toBe('image/gif')
  expect(bytes?.subarray(0, 6).toString()).toBe('GIF89a')
  expect(bytes?.includes('NETSCAPE2.0')).toBe(true)
  expect([bytes?.readUInt16LE(6), bytes?.readUInt16LE(8)]).toEqual([1280, 768])
  expect(bytes?.length).toBeLessThan(4500000)
  expect(await creditColumns(bytes!, 364)).toBeGreaterThan(100)
  const variant = await request(url + '&theme=sakura&style=world&format=png', 'GET', handler)
  expect(variant.res.getHeader('Content-Type')).toBe('image/png')
  expect(PNG.sync.read(variant.bytes!).height).toBe(720)
  expect(fetcher).toHaveBeenCalledTimes(3)
}, 15000)

it('serves 12 FPS on existing links and caches a smaller 6 FPS loop separately', async () => {
  // A busy village with an elder dragon, airship and both sky islands.
  const fetcher = vi.fn().mockResolvedValueOnce(graph(32)).mockResolvedValueOnce(graph(32))
  vi.stubGlobal('fetch', fetcher)
  const handler = liveHandler()
  const card = url + '&style=card&format=gif'
  const full = await request(card, 'GET', handler)
  const compact = await request(card + '&fps=6', 'GET', handler)
  for (const [bytes, rate] of [
    [full.bytes!, 12],
    [compact.bytes!, 6],
  ] as const) {
    expect([bytes.readUInt16LE(6), bytes.readUInt16LE(8)]).toEqual([1280, 832])
    expect(await creditColumns(bytes, 27)).toBeGreaterThan(100)
    const { delays, images } = gifFrames(bytes)
    expect(delays).toHaveLength(12 * rate)
    expect(images.size).toBe(delays.length)
    expect(delays.reduce((sum, delay) => sum + delay, 0)).toBe(1200)
    expect(Math.min(...delays)).toBe(Math.floor(100 / rate))
    expect(Math.max(...delays)).toBe(Math.ceil(100 / rate))
  }
  expect(compact.bytes!.length).toBeLessThan(full.bytes!.length)
  expect((await request(card, 'GET', handler)).bytes?.equals(full.bytes!)).toBe(true)
  expect(fetcher).toHaveBeenCalledTimes(2)
}, 15000)

it('credits live Pure World GIFs and leaves the reduced-motion still unmarked', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation(() => graph(0)),
  )
  const handler = liveHandler()
  const world = url + '&style=world'
  const gif = await request(world + '&format=gif&fps=6', 'GET', handler)
  const png = await request(world + '&format=png', 'GET', handler)
  expect(await creditColumns(gif.bytes!, 16)).toBeGreaterThan(100)
  expect(await creditColumns(png.bytes!, 16)).toBe(0)
})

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
  const compact = liveEmbed(origin, 'user-1', 'sakura', 'world', 'gif', true, 6)
  expect(compact.path).toBe(gif.path + '&fps=6')
  expect(compact.markdown).toBe(pair.markdown.replace('format=gif', 'format=gif&amp;fps=6'))
})

it('uses the chosen landscape in the image, still fallback, visit link and render cache', async () => {
  const link = liveEmbed(
    'https://valley.example.org',
    'alice',
    'sakura',
    'world',
    'gif',
    true,
    6,
    'frost',
  )
  expect(link.markdown.match(/biome=frost/g)).toHaveLength(3)
  expect(link.path).toContain('biome=frost')
  const fetcher = vi.fn().mockImplementation(() => graph(4))
  vi.stubGlobal('fetch', fetcher)
  const handler = liveHandler()
  const image = (id: string) => request(url + '&style=world&format=png&biome=' + id, 'GET', handler)
  const first = await image('frost')
  const second = await image('dunes')
  expect(first.res.statusCode).toBe(200)
  expect(second.res.statusCode).toBe(200)
  expect(first.bytes!.equals(second.bytes!)).toBe(false)
  expect((await image('frost')).bytes).toBe(first.bytes)
  expect(fetcher).toHaveBeenCalledTimes(2)
})
