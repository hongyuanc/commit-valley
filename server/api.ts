import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Connect, Plugin } from 'vite'
import { validLogin, type Calendar } from '../src/data/calendar.ts'
import { fetchCalendar, LookupError } from './github.ts'
import { liveHandler } from './live.ts'

const TTL = 15 * 60 * 1000
const CAPACITY = 128

export function calendarLookup(token?: string) {
  const cache = new Map<string, { until: number; value: Calendar }>()
  const requests = new Map<string, Promise<Calendar>>()
  return async (username: string, year?: number) => {
    if (!validLogin(username)) throw new LookupError(400)
    const login = username.toLowerCase()
    const key = login + (year === undefined ? '' : ':' + year)
    const hit = cache.get(key)
    if (hit && hit.until > Date.now()) return hit.value
    const inFlight = requests.get(key)
    if (inFlight) return inFlight
    const pending = fetchCalendar(login, token, year)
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

export function calendarHandler(token?: string) {
  const lookup = calendarLookup(token)
  return async (req: IncomingMessage, res: ServerResponse) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    try {
      if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET')
        throw new LookupError(405)
      }
      const url = new URL(req.url ?? '/', 'http://localhost')
      const year = url.searchParams.get('year')
      if (year !== null && (!/^\d{4}$/.test(year) || url.searchParams.getAll('year').length !== 1))
        throw new LookupError(422)
      const data = await lookup(
        url.searchParams.get('username') ?? '',
        year === null ? undefined : Number(year),
      )
      res.end(JSON.stringify(data))
    } catch (e) {
      const problem = e instanceof LookupError ? e : new LookupError(502)
      res.statusCode = problem.status
      res.end(JSON.stringify({ error: problem.message }))
    }
  }
}

export function middleware(token?: string): Connect.NextHandleFunction {
  const handle = calendarHandler(token)
  const live = liveHandler()
  return (req, res, next) => {
    const path = req.url?.split('?', 1)[0]
    if (path === '/api/calendar') return handle(req, res)
    if (path === '/api/valley') return live(req, res)
    return next()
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
