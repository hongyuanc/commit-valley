import type { IncomingMessage, ServerResponse } from 'node:http'
import { validLogin } from '../src/data/calendar.ts'
import { isTheme } from '../src/world/themes.ts'
import { fetchCalendar, LookupError } from './github.ts'

const lifetime = 3600
const allowed = ['username', 'theme', 'style', 'format']

function options(url: string) {
  const params = new URL(url, 'http://localhost').searchParams
  for (const key of params.keys())
    if (!allowed.includes(key) || params.getAll(key).length > 1) throw new LookupError(400)
  const username = params.get('username') ?? ''
  const theme = params.get('theme') ?? 'meadow'
  const style = params.get('style') ?? 'evolution'
  const format = params.get('format') ?? 'gif'
  if (
    !validLogin(username) ||
    !isTheme(theme) ||
    (style !== 'evolution' && style !== 'card' && style !== 'world') ||
    (format !== 'gif' && format !== 'png')
  )
    throw new LookupError(400)
  return { login: username.toLowerCase(), theme, style, format } as const
}

async function draw({ login, theme, style, format }: ReturnType<typeof options>) {
  // Always fetch anonymously, even on a local server with a GraphQL credential.
  const [calendar, { render }] = await Promise.all([
    fetchCalendar(login),
    import('../output/renderer/valley.mjs'),
  ])
  const image = await render(calendar, theme, style, format)
  const bytes = Buffer.from(await image.arrayBuffer())
  return { bytes, until: Date.now() + lifetime * 1000 }
}

export function liveHandler() {
  // Coalesce identical work on a warm instance. The CDN can serve the
  // same result across instances, but mustn't extend the freshness window.
  const cache = new Map<string, Awaited<ReturnType<typeof draw>>>()
  const pending = new Map<string, ReturnType<typeof draw>>()
  async function image(request: ReturnType<typeof options>) {
    const key = JSON.stringify(request)
    const hit = cache.get(key)
    if (hit && hit.until > Date.now()) return hit
    const active = pending.get(key)
    if (active) return active
    if (pending.size >= 3) throw new LookupError(503)
    const job = draw(request)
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
      const { bytes, until } = await image(request)
      const seconds = Math.max(1, Math.ceil((until - Date.now()) / 1000))
      res.setHeader('Content-Type', 'image/' + request.format)
      res.setHeader('Content-Length', bytes.length)
      res.setHeader('Cache-Control', 'no-cache')
      res.setHeader(
        'Vercel-CDN-Cache-Control',
        'public, s-maxage=' + seconds + ', stale-if-error=86400',
      )
      res.end(req.method === 'HEAD' ? undefined : bytes)
    } catch (error) {
      res.statusCode = error instanceof LookupError ? error.status : 502
      res.end()
    }
  }
}
