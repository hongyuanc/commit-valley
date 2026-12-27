import type { Connect, Plugin } from 'vite'
import { validLogin, type Calendar } from '../src/data/calendar.ts'
import { fetchCalendar, LookupError } from './github.ts'

const TTL = 15 * 60 * 1000
const CAPACITY = 128

export function calendarLookup(token?: string) {
  const cache = new Map<string, { until: number; value: Calendar }>()
  const requests = new Map<string, Promise<Calendar>>()
  return async (username: string) => {
    if (!validLogin(username)) throw new LookupError(400)
    const key = username.toLowerCase()
    const hit = cache.get(key)
    if (hit && hit.until > Date.now()) return hit.value
    const inFlight = requests.get(key)
    if (inFlight) return inFlight
    const pending = fetchCalendar(key, token)
    requests.set(key, pending)
    try {
      const value = await pending
      cache.delete(key)
      if (cache.size >= CAPACITY) cache.delete(cache.keys().next().value!)
      cache.set(key, { value, until: Date.now() + TTL })
      return value
    } finally {
      requests.delete(key)
    }
  }
}

export function middleware(token?: string): Connect.NextHandleFunction {
  const lookup = calendarLookup(token)
  return async (req, res, next) => {
    const raw = req.url ?? '/'
    if (raw.split('?', 1)[0] !== '/api/calendar') return next()
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    try {
      if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET')
        throw new LookupError(405)
      }
      const url = new URL(raw, 'http://localhost')
      const data = await lookup(url.searchParams.get('username') ?? '')
      res.end(JSON.stringify(data))
    } catch (e) {
      const problem = e instanceof LookupError ? e : new LookupError(502)
      res.statusCode = problem.status
      res.end(JSON.stringify({ error: problem.message }))
    }
  }
}

export function calendarApi(token?: string): Plugin {
  const api = middleware(token)
  return {
    name: 'commit-valley-local-calendar',
    configureServer(server) {
      server.middlewares.use(api)
    },
    configurePreviewServer(server) {
      server.middlewares.use(api)
    },
  }
}
