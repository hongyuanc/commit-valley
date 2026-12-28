import { createServer, type ServerResponse } from 'node:http'
import { readFileSync, readdirSync } from 'node:fs'
import { extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { middleware } from './api.ts'

const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
}

function fail(res: ServerResponse, code: number) {
  res.writeHead(code).end()
}

/** Run only the built client and the anonymous calendar API. Files are
 * enumerated at startup so a request can never choose a filesystem path. */
export function createSite() {
  const dist = new URL('../dist/', import.meta.url)
  const files = new Map<string, { type: string; body: Buffer }>()
  function add(path: string) {
    const type = types[extname(path)]
    if (type) files.set('/' + path, { type, body: readFileSync(new URL(path, dist)) })
  }
  add('index.html')
  add('cottage.png')
  for (const name of readdirSync(new URL('assets/', dist))) add('assets/' + name)
  const calendar = middleware()
  return createServer((req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'no-referrer')
    calendar(req, res, () => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.setHeader('Allow', 'GET, HEAD')
        return fail(res, 405)
      }
      const path = req.url?.split('?', 1)[0]
      const file = files.get(path === '/' ? '/index.html' : (path ?? ''))
      if (!file) return fail(res, 404)
      res.writeHead(200, {
        'Content-Type': file.type,
        'Content-Length': file.body.length,
        'Cache-Control': path?.startsWith('/assets/')
          ? 'public, max-age=31536000, immutable'
          : 'no-cache',
      })
      res.end(req.method === 'HEAD' ? undefined : file.body)
    })
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 4173)
  const server = createSite()
  server.listen(port, '127.0.0.1', () => {
    const address = server.address()
    if (address && typeof address !== 'string')
      console.log('Commit Valley at http://127.0.0.1:' + address.port)
  })
}
