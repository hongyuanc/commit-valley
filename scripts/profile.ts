import { once } from 'node:events'
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { unzipSync } from 'fflate'
import { createSite } from '../server/site.ts'
import { validLogin } from '../src/data/calendar.ts'
import { isTheme, type Theme } from '../src/world/themes.ts'

const start = '<!-- commit-valley:start -->'
const end = '<!-- commit-valley:end -->'
const styles = { world: 'Pure World', card: 'Adventurer Card', evolution: 'Evolution' }
type Style = keyof typeof styles

/** Reject ambiguous markers before changing any image. Preserve all other
 * text byte-for-byte, including the README's existing line endings. */
export function insertValley(original: string, snippet: string) {
  const newline = original.includes('\r\n') ? '\r\n' : '\n'
  const block = [start, '', snippet.trim(), '', end].join('\n').replaceAll('\n', newline)
  const a = original.indexOf(start)
  const b = original.indexOf(end)
  if (a === -1 && b === -1) {
    const gap =
      !original || original.endsWith(newline + newline)
        ? ''
        : original.endsWith(newline)
          ? newline
          : newline + newline
    return original + gap + block + newline
  }
  if (
    a === -1 ||
    b < a ||
    a !== original.lastIndexOf(start) ||
    b !== original.lastIndexOf(end) ||
    !/^<!-- commit-valley:start -->$/m.test(original) ||
    !/^<!-- commit-valley:end -->$/m.test(original)
  )
    throw new Error('Expected one matching pair of Commit Valley markers on their own lines.')
  return original.slice(0, a) + block + original.slice(b + end.length)
}

/** Use the same export as the button, including its reduced-motion image.
 * A fresh context and the anonymous server exclude saved records and tokens. */
export async function renderProfile(base: string, login: string, theme: Theme, style: Style) {
  const { chromium } = await import('playwright')
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await page.goto(base + '/?user=' + login + '&year=rolling&theme=' + theme)
    const failure = page.getByRole('alert')
    const loaded = page.getByRole('button', { name: 'GitHub world @' + login + ' · Choose world' })
    await loaded.or(failure).first().waitFor({ timeout: 20_000 })
    if (await failure.count()) throw new Error(await failure.first().innerText())
    const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
    await click('Export')
    await click('Download files')
    await click(styles[style])
    if (style !== 'evolution') await page.getByRole('button', { name: /^GIF/ }).click()
    await page.getByRole('checkbox', { name: /Include a still/ }).check()
    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 60_000 }),
      click('Download ZIP'),
    ])
    const files = unzipSync(await readFile(await download.path()))
    const stem =
      'commit-valley' +
      (theme === 'meadow' ? '' : '-' + theme) +
      (style === 'world' ? '' : '-' + style)
    const gif = stem + '.gif',
      still = stem + '-still.png'
    if (!files[gif] || !files[still] || !files['embed.md'])
      throw new Error('Incomplete profile export.')
    return {
      images: { [gif]: files[gif], [still]: files[still] },
      markdown: new TextDecoder().decode(files['embed.md']),
    }
  } finally {
    await browser.close()
  }
}

async function save(path: string, data: string | Uint8Array) {
  const temporary = path + '.' + process.pid + '.tmp'
  await writeFile(temporary, data, { flag: 'wx' })
  await rename(temporary, path)
}

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      theme: { type: 'string', default: 'meadow' },
      style: { type: 'string', default: 'evolution' },
      readme: { type: 'string' },
    },
  })
  const login = positionals[0]?.replace(/^@/, '').toLowerCase()
  const { theme, style } = values
  if (
    positionals.length !== 1 ||
    !validLogin(login) ||
    !isTheme(theme) ||
    !Object.hasOwn(styles, style)
  )
    throw new Error(
      'Use npm run profile -- USER [--theme meadow|sakura|neon] [--style world|card|evolution] [--readme PATH]',
    )
  const path = values.readme ? resolve(values.readme) : undefined
  if (path && !path.toLowerCase().endsWith('.md')) throw new Error('Choose a Markdown file.')
  const original = path ? await readFile(path, 'utf8') : ''
  if (path) insertValley(original, '')
  const dir = path ? dirname(path) : resolve('output/profile', login)
  const server = createSite()
  try {
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('Could not start local generator.')
    const { images, markdown } = await renderProfile(
      'http://127.0.0.1:' + address.port,
      login,
      theme,
      style as Style,
    )
    await mkdir(dir, { recursive: true })
    if (path) {
      if ((await readFile(path, 'utf8')) !== original)
        throw new Error('The README changed during export. Retry the command.')
      for (const name of Object.keys(images)) {
        const existing = await readFile(resolve(dir, name)).catch(
          (error: NodeJS.ErrnoException) => {
            if (error.code !== 'ENOENT') throw error
          },
        )
        if (
          existing &&
          !original
            .slice(original.indexOf(start), original.indexOf(end))
            .includes('./' + name + '"')
        )
          throw new Error('An unmanaged image already exists: ' + name)
      }
    }
    for (const [name, data] of Object.entries(images)) await save(resolve(dir, name), data)
    if (path) await save(path, insertValley(original, markdown))
    else await save(resolve(dir, 'embed.md'), markdown)
    console.log('Updated ' + (path ?? dir))
  } finally {
    server.close()
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
}
