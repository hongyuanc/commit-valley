import type { IncomingMessage, ServerResponse } from 'node:http'
import { validLogin } from '../src/data/calendar.ts'
import { isBiome } from '../src/world/biomes.ts'
import { isTheme } from '../src/world/themes.ts'
import { fetchCalendar, LookupError } from './github.ts'

const lifetime = 3600
const allowed = ['username', 'theme', 'style', 'format', 'fps', 'biome', 'year']

function options(url: string) {
  const params = new URL(url, 'http://localhost').searchParams
  for (const key of params.keys())
    if (!allowed.includes(key) || params.getAll(key).length > 1) throw new LookupError(400)
  const username = params.get('username') ?? ''
  const theme = params.get('theme') ?? 'meadow'
  const style = params.get('style') ?? 'evolution'
  const format = params.get('format') ?? 'gif'
  const biome = params.get('biome') ?? undefined
  const fps = params.get('fps') ?? '12'
  const value = params.get('year')
  const year = value === null ? undefined : Number(value)
  if (
    value !== null &&
    (!/^\d{4}$/.test(value) || Number(value) < 2008 || Number(value) > new Date().getUTCFullYear())
  )
    throw new LookupError(400)
  if (
    (biome !== undefined && !isBiome(biome)) ||
    !validLogin(username) ||
    !isTheme(theme) ||
    (style !== 'evolution' && style !== 'card' && style !== 'world') ||
    (format !== 'gif' && format !== 'png') ||
    (fps !== '12' && fps !== '6') ||
    (format === 'png' && params.has('fps'))
  )
    throw new LookupError(400)
  return {
    login: username.toLowerCase(),
    year,
    biome,
    theme,
    style,
    format,
    fps: fps === '6' ? 6 : 12,
  } as const
}

type Frame = (bytes: Uint8Array) => void

async function publicCalendar(login: string, year?: number) {
  const today = new Date().toISOString().slice(0, 10)
  if (year === undefined || year + '-12-31' <= today) return fetchCalendar(login, undefined, year)
  // The ordinary public graph already contains the whole year so far.
  const calendar = await fetchCalendar(login)
  const days = calendar.days.filter((day) => day.date.startsWith(year + '-') && day.date <= today)
  if (days[0]?.date !== year + '-01-01') throw new LookupError(502)
  return { login, days }
}

async function draw(
  { login, year, biome, theme, style, format, fps }: ReturnType<typeof options>,
  onFrame: Frame,
) {
  // Always fetch anonymously, even on a local server with a GraphQL credential.
  const [calendar, { render }] = await Promise.all([
    publicCalendar(login, year),
    import('../output/renderer/valley.mjs'),
  ])
  const image = await render({ ...calendar, year }, theme, style, format, onFrame, fps, biome)
  const bytes = Buffer.from(await image.arrayBuffer())
  return { bytes, until: Date.now() + lifetime * 1000 }
}

export function liveHandler() {
  // Coalesce identical work on a warm instance. The CDN can serve the
  // same result across instances, but mustn't extend the freshness window.
  const cache = new Map<string, Awaited<ReturnType<typeof draw>>>()
  const pending = new Map<string, ReturnType<typeof draw>>()
  async function image(request: ReturnType<typeof options>, onFrame: Frame) {
    const key = JSON.stringify(request)
    const hit = cache.get(key)
    if (hit && hit.until > Date.now()) return hit
    const active = pending.get(key)
    if (active) return active
    if (pending.size >= 3) throw new LookupError(503)
    const job = draw(request, onFrame)
    pending.set(key, job)
    try {
      const result = await job
      cache.delete(key)
      if (cache.size >= 12) cache.delete(cache.keys().next().value!)
      cache.set(key, result)
      return result
    } finally {
      pending.delete(key)
    }
  }

  return async (req: IncomingMessage, res: ServerResponse) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cache-Control', 'no-store')
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.setHeader('Allow', 'GET, HEAD')
        throw new LookupError(405)
      }
      const request = options(req.url ?? '/')
      function headers(seconds: number) {
        res.setHeader('Content-Type', 'image/' + request.format)
        res.setHeader('Cache-Control', 'no-cache')
        res.setHeader(
          'Vercel-CDN-Cache-Control',
          'public, s-maxage=' + seconds + ', stale-if-error=86400',
        )
      }
      // Send the cover as soon as it is encoded. A proxy needn't wait for
      // all the historical scenes to be painted before seeing image data.
      let sent = 0
      const { bytes, until } = await image(request, (frames) => {
        if (req.method === 'HEAD' || res.destroyed || (sent && frames.length - sent < 32768)) return
        if (!sent) headers(lifetime)
        res.write(frames.subarray(sent))
        sent = frames.length
      })
      if (!sent) {
        headers(Math.max(1, Math.ceil((until - Date.now()) / 1000)))
        res.setHeader('Content-Length', bytes.length)
      }
      res.end(req.method === 'HEAD' ? undefined : sent ? bytes.subarray(sent) : bytes)
    } catch (error) {
      if (res.headersSent) return res.destroy()
      res.statusCode = error instanceof LookupError ? error.status : 502
      res.end()
    }
  }
}
