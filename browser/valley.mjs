import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { after, before, test } from 'node:test'
import { unzipSync } from 'fflate'
import { chromium, webkit } from 'playwright'
import { PNG } from 'pngjs'
import { preview } from 'vite'

// Run the built site on a private ephemeral port. Use only local artwork,
// examples and simulated GitHub responses, even if the user has a token.
let server
let base
before(async () => {
  server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
  base = 'http://127.0.0.1:' + server.httpServer.address().port + '/'
})
after(() => server?.close())

const button = (page, name) => page.getByRole('button', { name, exact: true })
const focused = (locator) => locator.evaluate((el) => document.activeElement === el)

async function recover(page) {
  let blocked = true
  await page.route('**/meadow*.png*', (route) => (blocked ? route.abort() : route.continue()))
  await page.goto(base)
  await button(page, 'Retry').click()
  await button(page, 'Retry').waitFor()
  blocked = false
  await button(page, 'Retry').click()
  await page.locator('.map canvas').waitFor()
}

async function visitSites(page, native = false) {
  await page.goto(base)
  await button(page, native ? '1:1 native pixels' : 'Zoom out').click()
  const sites = page.locator('.site')
  assert.equal(await sites.count(), 13)
  for (const site of await sites.all()) {
    const title = (await site.getAttribute('aria-label')).split(',')[0]
    const { x, y, width, height } = await site.boundingBox()
    // A real coordinate catches a neighbor's decorative arrow intercepting the tap.
    await page.touchscreen.tap(x + width / 2, y + height / 2)
    assert.equal(await page.locator('.note-title strong').innerText(), title)
    assert.equal(await site.getAttribute('aria-pressed'), 'true')
    const note = await page.locator('#landmark').boundingBox()
    assert.ok(note.y > y + height, 'The open chapter leaves the selected building visible')
    await button(page, 'Close landmark details').click()
  }
}

// Compare the actual composited screen with each opaque native pixel. At
// 3× density the 2× artwork occupies 373 1/3 CSS pixels, a rounding trap.
async function pixels(page) {
  await page.goto(base)
  await page.locator('.map canvas').waitFor()
  await page.evaluate(() => document.fonts.ready)
  async function compare(scale) {
    await page.mouse.move(1, 1)
    const shot = await page.screenshot({ scale: 'device' })
    const errors = await page.evaluate(
      async ({ src, scale }) => {
        const canvas = document.querySelector('.map canvas')
        const { x, y } = canvas.getBoundingClientRect()
        const img = new Image()
        img.src = src
        await img.decode()
        const visible = document.createElement('canvas')
        visible.width = canvas.width * scale
        visible.height = canvas.height * scale
        const ctx = visible.getContext('2d')
        ctx.drawImage(img, -Math.round(x * devicePixelRatio), -Math.round(y * devicePixelRatio))
        const actual = ctx.getImageData(0, 0, visible.width, visible.height).data
        const native = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
        let mismatches = 0
        for (let i = 0; i < visible.height; i++)
          for (let j = 0; j < visible.width; j++) {
            const p = (Math.floor(i / scale) * canvas.width + Math.floor(j / scale)) * 4
            const q = (i * visible.width + j) * 4
            if (
              native[p + 3] === 255 &&
              (native[p] !== actual[q] ||
                native[p + 1] !== actual[q + 1] ||
                native[p + 2] !== actual[q + 2])
            )
              mismatches++
          }
        return mismatches
      },
      { scale, src: 'data:image/png;base64,' + shot.toString('base64') },
    )
    assert.equal(errors, 0)
  }
  for (const name of ['Meadow', 'Sakura', 'Neon']) {
    await button(page, name).click()
    await compare(2)
    await button(page, '1:1 native pixels').click()
    await compare(1)
    await page.locator('.viewport').focus()
    await page.keyboard.press('+')
    await compare(2)
  }
}

async function keyboard(page) {
  await page.goto(base)
  await page.locator('.site').first().click()
  const slider = page.getByRole('slider')
  await slider.focus()
  await page.keyboard.press('End')
  await page.keyboard.press('ArrowLeft')
  const detail = page.locator('.detail')
  const selected = await detail.innerText()
  const { x, y } = await slider.boundingBox()
  await page.mouse.move(x + 20, y + 9)
  await detail.filter({ hasNotText: selected }).waitFor()
  await page.mouse.move(1, 1)
  await detail.filter({ hasText: selected }).waitFor()
  assert.equal(await slider.getAttribute('aria-valuetext'), selected)
  assert(await focused(slider))
  await page.keyboard.press('Escape')
  for (const trigger of [
    button(page, 'How it works'),
    page.locator('.selection'),
    page.locator('.chronicle-open'),
    button(page, 'Export'),
  ]) {
    await trigger.focus()
    await page.keyboard.press('Enter')
    await page.locator('dialog[open]').waitFor()
    await page.keyboard.press('Escape')
    await page.locator('dialog').waitFor({ state: 'hidden' })
    assert(await focused(trigger))
  }
}

async function demoIslands(page) {
  await page.goto(base + '?example=legacy&year=2024&islands=1')
  const chart = page.locator('.sea-chart')
  await chart.waitFor()
  assert.equal(await chart.locator('button').count(), 10)
  assert.match(await chart.locator('button[aria-pressed=true]').innerText(), /2024/)
  await chart.locator('button').filter({ hasText: '2023' }).press('Enter')
  assert.equal(await page.locator('.stats b').first().textContent(), '5')
  assert.equal(new URL(page.url()).searchParams.has('islands'), false)
  await button(page, 'Archipelago · 2023').press('Enter')
  await chart.locator('button').filter({ hasText: '2024' }).press('Enter')
  assert.equal(await page.locator('.stats b').first().textContent(), '1,048')
  await button(page, 'Zoom in').click()
  await page.locator('.site').first().press('Enter')
  await page.locator('.award-day').click()
  const date = await page.locator('.detail').innerText()
  assert.match(date, /2024/)
  const position = await page.locator('.map').getAttribute('style')
  for (const theme of ['Sakura', 'Neon', 'Meadow']) {
    await button(page, theme).click()
    assert.equal(await page.locator('.detail').innerText(), date)
    assert.equal(await page.locator('.map').getAttribute('style'), position)
    assert.equal(new URL(page.url()).searchParams.get('year'), '2024')
  }
}

async function archipelago(page) {
  const calls = []
  let fail = true
  await page.route('**/api/valley?*', (route) => route.fulfill({ path: 'public/cottage.png' }))
  await page.route('**/api/calendar?*', (route) => {
    const year = new URL(route.request().url()).searchParams.get('year')
    calls.push(year)
    if (year === '2024' && fail) {
      fail = false
      return route.fulfill({ status: 429, json: { error: 'Try again later.' } })
    }
    const start = year ? year + '-01-01' : '2025-01-03'
    const days = Array.from({ length: year === '2024' ? 366 : 365 }, (_, i) => ({
      date: new Date(Date.parse(start) + i * 86400000).toISOString().slice(0, 10),
      count: year === '2024' ? 2 : year || i < 363 ? 1 : 0,
    }))
    return route.fulfill({ json: { login: 'valley-test', days } })
  })
  await page.goto(base + '?user=valley-test')
  const open = page.locator('.island-open')
  const stats = page.locator('.stats .stat b').first()
  const chart = page.locator('.sea-chart')
  await button(page, 'Archipelago · 2026').waitFor()
  assert.equal(await stats.textContent(), '0')
  await open.press('Enter')
  assert.equal(
    await page.locator('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth),
    true,
  )
  assert.equal(await chart.locator('button').count(), 2)
  await page.getByLabel('Year to add').selectOption('2024')
  await button(page, 'Add from GitHub').click()
  await page.getByRole('alert').filter({ hasText: 'Try again' }).waitFor()
  await button(page, 'Add from GitHub').click()
  await button(page, 'Archipelago · 2024').waitFor()
  assert.equal(await stats.textContent(), '732')
  assert.equal(new URL(page.url()).searchParams.get('year'), '2024')
  const pixels = () => page.locator('.map canvas').evaluate((c) => c.toDataURL())
  const original = await pixels()
  await button(page, 'Export').click()
  const snippet = page.locator('code.snippet')
  assert.doesNotMatch(await snippet.textContent(), /year=2024/)
  await button(page, '2024 island').click()
  assert.equal((await snippet.textContent()).match(/year=2024/g).length, 2)
  await button(page, 'Download files').click()
  const track = page.getByRole('slider', { name: 'Preview position' })
  await track.press('End')
  assert.match(await track.getAttribute('aria-valuetext'), /Dec 31, 2024.*732 contributions/)
  await button(page, 'Pure World').click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    button(page, 'Download PNG').click(),
  ])
  assert.equal(download.suggestedFilename(), 'commit-valley-2024.png')
  const bytes = await readFile(await download.path())
  assert.equal(
    await page.evaluate(
      async (url) => {
        const img = new Image()
        img.src = url
        await img.decode()
        return img.naturalWidth
      },
      'data:image/png;base64,' + bytes.toString('base64'),
    ),
    1680,
  )
  await page.keyboard.press('Escape')
  await open.click()
  await button(page, 'Last 365 days').click()
  assert.equal(await stats.textContent(), '363')
  await open.click()
  await chart.locator('button').filter({ hasText: '2025' }).click()
  await button(page, 'Archipelago · 2025').waitFor()
  assert.equal(await stats.textContent(), '365')
  await open.click()
  await chart.locator('button').filter({ hasText: '2024' }).click()
  assert.equal(await pixels(), original)
  assert.deepEqual(calls, [null, '2024', '2024', '2025'])
  await page.reload()
  await button(page, 'Archipelago · 2024').waitFor()
  assert.equal(await pixels(), original)
  assert.deepEqual(calls, [null, '2024', '2024', '2025', null])
  await page.locator('.chronicle-open').click()
  await button(page, 'History').click()
  const [copy] = await Promise.all([
    page.waitForEvent('download'),
    button(page, 'Save a copy').click(),
  ])
  const file = await readFile(await copy.path())
  await page.keyboard.press('Escape')
  await page.locator('.selection').click()
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'islands.json', mimeType: 'application/json', buffer: file })
  await page.getByText('Imported world', { exact: true }).waitFor()
  assert.equal(await pixels(), original)
  await open.click()
  assert.equal(await chart.locator('button').count(), 3)
  assert.equal(await button(page, 'Add from GitHub').count(), 0)
  await chart.locator('button').filter({ hasText: '2026' }).click()
  assert.equal(await stats.textContent(), '0')
  assert.equal(calls.length, 5)
}

async function chronicle(page) {
  let season = 0
  await page.route('**/api/calendar?*', (route) => {
    const days = Array.from({ length: 365 }, (_, i) => ({
      date: new Date(Date.UTC(season === 2 ? 2026 : 2025, 0, i + 1)).toISOString().slice(0, 10),
      count: season === 2 || i >= (season ? 160 : 100) ? 0 : 8,
    }))
    return route.fulfill({ json: { login: 'valley-test', days } })
  })
  await page.goto(base + '?user=valley-test')
  const chronicle = page.locator('.chronicle-open')
  await chronicle.filter({ hasText: 'Township' }).waitFor()
  season++
  await button(page, 'Generate').click()
  await chronicle.filter({ hasText: 'Flourishing Valley' }).click()
  assert.match(await page.locator('.welcome-back').innerText(), /Hilltop castle/)
  season++
  await page.reload()
  await button(page, 'Archipelago · 2026').click()
  await button(page, 'All years').click()
  await chronicle.filter({ hasText: 'Flourishing Valley' }).click()
  await button(page, 'History').click()
  assert.match(await page.locator('dialog').innerText(), /0 contributions · 0 active days/)
  await button(page, 'Overview').click()
  await button(page, 'Watch it grow').click()
  assert.equal(await button(page, 'Download files').getAttribute('aria-pressed'), 'true')
  await button(page, 'Play preview').waitFor()
  const track = page.getByRole('slider', { name: 'Preview position' })
  assert.equal(await track.inputValue(), '0')
  await track.press('End')
  assert.match(await track.getAttribute('aria-valuetext'), /1,280 contributions/)
  await page.keyboard.press('Escape')
  await page.locator('dialog').waitFor({ state: 'hidden' })
  assert(await focused(chronicle))
}

async function pin(page) {
  await page.goto(base)
  await page.locator('.chronicle-open').click()
  await button(page, 'View all achievements').click()
  await button(page, 'Find Stone bridge on the map').click()
  await page.locator('.pin').waitFor()
  assert.equal(await page.locator('.note-title strong').innerText(), 'Stone bridge')
  assert.match(await page.locator('.reason').innerText(), /26 active weeks/)
  const date = page.locator('.award-day')
  await date.tap()
  assert.ok(
    (await page.locator('.detail').innerText()).startsWith(
      (await date.innerText()).replace('Earned ', ''),
    ),
  )
  await page.keyboard.press('Escape')
  await page.locator('.pin').waitFor({ state: 'hidden' })
  assert.equal(await page.locator('.site').count(), 13)
}

async function missingSky(page) {
  let blocked = true
  await page.route('**/morning*.png*', (route) => (blocked ? route.abort() : route.continue()))
  await page.goto(base)
  await button(page, 'Export').click()
  await button(page, 'Pure World').click()
  const gif = page.locator('.formats button').filter({ hasText: 'GIF' })
  await gif.click()
  await button(page, 'Retry preview').waitFor()
  await page.locator('.formats button').filter({ hasText: 'SVG' }).click()
  await page.locator('.playback .cutout').waitFor()
  await gif.click()
  await button(page, 'Retry preview').waitFor()
  blocked = false
  await button(page, 'Retry preview').click()
  await page.locator('.playback canvas').waitFor()
}

async function embed(page, theme = 'meadow') {
  await page.goto(base + '?theme=' + theme)
  await button(page, 'Export').click()
  await button(page, 'Pure World').click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    button(page, 'Download PNG').click(),
  ])
  const file = download.suggestedFilename()
  assert.equal(file, theme === 'meadow' ? 'commit-valley.png' : 'commit-valley-' + theme + '.png')
  await page.getByText('View Markdown', { exact: true }).click()
  assert.ok((await page.locator('code.snippet').innerText()).includes('(./' + file + ')'))
  const png = await readFile(await download.path())
  const dimensions = await page.evaluate(
    async (src) => {
      const img = new Image()
      img.src = src
      await img.decode()
      return [img.naturalWidth, img.naturalHeight]
    },
    'data:image/png;base64,' + png.toString('base64'),
  )
  assert.deepEqual(dimensions, [1680, 906])

  const url = await page.locator('.playback canvas').evaluate((canvas) => canvas.toDataURL())
  const preview = PNG.sync.read(Buffer.from(url.split(',')[1], 'base64'))
  const image = PNG.sync.read(png)
  assert.equal(image.width, preview.width * 3)
  assert.equal(image.height, preview.height * 3)
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      const source = Math.floor(y / 3) * preview.width + Math.floor(x / 3)
      const expected = preview.data.readUInt32BE(source * 4)
      const actual = image.data.readUInt32BE((y * image.width + x) * 4)
      if (actual !== expected) assert.fail(`PNG differs from its preview at (${x}, ${y})`)
    }
  }
}

async function reducedEmbed(page) {
  await page.goto(base)
  await page.waitForLoadState('networkidle')
  const requests = []
  const offline = (route) => {
    requests.push(new URL(route.request().url()).pathname)
    return route.abort()
  }
  await page.route('http*/**', offline)
  const skies = new Set()
  for (const theme of ['Neon', 'Sakura', 'Meadow']) {
    await button(page, theme).click()
    const sky = await page.locator('.app').evaluate((el) => getComputedStyle(el).backgroundImage)
    assert.notEqual(sky, 'none')
    skies.add(sky)
    await page.locator('.chronicle-open').click()
    await button(page, 'View all achievements').click()
    assert.equal(await page.locator('.entry').count(), 22)
    await page.keyboard.press('Escape')
    await page.locator('dialog').waitFor({ state: 'hidden' })
  }
  assert.equal(skies.size, 3)
  await button(page, 'Export').click()
  await button(page, 'Pure World').click()
  await page.locator('.formats button').filter({ hasText: 'SVG' }).click()
  await page.getByRole('checkbox', { name: /Include a still/ }).check()
  const snippet = await page.locator('code.snippet').textContent()
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 30000 }),
    button(page, 'Download ZIP').click(),
  ])
  assert.equal(download.suggestedFilename(), 'commit-valley-svg-readme.zip')
  const files = unzipSync(await readFile(await download.path()))
  const still = 'commit-valley-svg-still.png'
  const animation = 'commit-valley.svg'
  assert.deepEqual(Object.keys(files).sort(), [still, animation, 'embed.md'])
  assert.equal(new TextDecoder().decode(files['embed.md']).trim(), snippet.trim())

  await page.unroute('http*/**', offline)
  assert.deepEqual(requests, [])

  // Test the downloaded snippet as a reader would see it in a separate document.
  await page.route(base + 'reader/', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html>' + snippet }),
  )
  for (const [name, contentType] of [
    [still, 'image/png'],
    [animation, 'image/svg+xml'],
  ]) {
    await page.route(base + 'reader/' + name, (route) =>
      route.fulfill({ contentType, body: Buffer.from(files[name]) }),
    )
  }
  for (const [reducedMotion, expected] of [
    ['reduce', still],
    ['no-preference', animation],
  ]) {
    await page.emulateMedia({ reducedMotion })
    await page.goto(base + 'reader/')
    const result = await page.locator('picture img').evaluate(async (img) => {
      await img.decode()
      return [img.currentSrc, img.naturalWidth, img.naturalHeight]
    })
    assert.deepEqual(result, [base + 'reader/' + expected, 1120, 604])
  }
}

async function invitation(page) {
  const params = '?grow=1&theme=sakura'
  await page.goto(base + params)
  const input = page.getByRole('textbox', { name: 'GitHub username' })
  await page.waitForFunction(() => document.activeElement?.id === 'username')
  assert.equal(await input.inputValue(), '')
  assert.equal(await button(page, 'Sakura').getAttribute('aria-pressed'), 'true')
  await page.goto(base + '?example=weekly&theme=neon')
  await button(page, 'Export').click()
  const snippet = page.locator('code.snippet')
  assert.equal(await button(page, 'Evolution').getAttribute('aria-pressed'), 'true')
  await page.getByText('Personalize your valley').click()
  const titles = page.getByRole('combobox', { name: 'Earned title' })
  assert.equal(await titles.inputValue(), '')
  assert.doesNotMatch(await snippet.textContent(), /The Friday Regular/)
  await titles.selectOption('The Dragonkeeper')
  assert.match(await snippet.textContent(), /The Dragonkeeper/)
  await titles.selectOption('')
  assert.doesNotMatch(await snippet.textContent(), /The Dragonkeeper/)
  await button(page, 'Pure World').click()
  const story = await snippet.textContent()
  assert.match(story, /Fictional example · .*Friday.*mecha dragon/)
  const href = await page
    .getByRole('link', { name: 'Grow yours with Commit Valley' })
    .getAttribute('href')
  assert.ok(story.includes('](' + href + ')'))
  assert.doesNotMatch(href, /localhost|127.0.0.1|example-friday/)
  const toggle = page.getByRole('checkbox', { name: /personal caption/ })
  await toggle.uncheck()
  assert.equal(await snippet.textContent(), '![My Commit Valley · Neon](./commit-valley-neon.png)')
  await toggle.check()
  assert.equal(await snippet.textContent(), story)
  await button(page, 'Evolution').click()
  const track = page.getByRole('slider', { name: 'Preview position' })
  await track.waitFor()
  assert.match(await track.getAttribute('aria-valuetext'), /52 contributions/)
  await track.press('Home')
  for (let i = 0; i < 18; i++) await track.press('ArrowRight')
  assert.match(await track.getAttribute('aria-valuetext'), /1 contribution ·/)
  await track.press('End')
  assert.match(await track.getAttribute('aria-valuetext'), /52 contributions/)
}

async function replays(page) {
  for (const [id, theme] of [
    ['busy', 'meadow'],
    ['weekly', 'neon'],
    ['bursts', 'sakura'],
  ]) {
    await page.goto(base + '?example=' + id + '&theme=' + theme)
    await page.locator('.map canvas').waitFor()
    await page.evaluate(() => document.fonts.ready)
    const name = page.locator('.selection strong')
    assert.ok(
      await name.evaluate((node) => node.scrollWidth <= node.clientWidth),
      id + ' fits in the dock',
    )
    await button(page, 'Export').click()
    const track = page.getByRole('slider', { name: 'Preview position' })
    await track.waitFor()
    assert.equal(await track.inputValue(), '0')
    const pixels = async (frame) => {
      await track.fill(String(frame))
      return page.locator('.playback canvas').evaluate((canvas) => canvas.toDataURL())
    }
    const cover = await pixels(0)
    const pass = await pixels(121)
    assert.ok(cover !== pass)
    await pixels(46)
    assert.ok(pass === (await pixels(121)), 'seeking back reproduces the same frame')
    assert.ok(cover === (await pixels(0)), 'rewinding restores the original cover')
  }
}

async function headerSpacing(page) {
  // The rolling period has the widest island button. Check the widths where
  // it moves into the row and where the theme and navigation labels appear.
  await page.goto(base + '?example=busy&year=rolling')
  await button(page, 'Archipelago · Last 365 days').waitFor()
  const input = page.getByRole('textbox', { name: 'GitHub username' })
  await input.fill('valley-test')
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [
    [1600, 1000],
    [1541, 900],
    [1280, 800],
    [1260, 840],
    [980, 680],
    [750, 400],
    [706, 375],
    [540, 320],
  ]) {
    await page.setViewportSize({ width, height })
    const logo = await page.locator('.brand h1').boundingBox()
    const form = await page.locator('.search').boundingBox()
    assert.ok(logo.x + logo.width + 5 <= form.x, `logo clears focused search at ${width}px`)
    const fits = await input.evaluate((field) => {
      const style = getComputedStyle(field, '::placeholder')
      const pen = document.createElement('canvas').getContext('2d')
      pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      return pen.measureText(field.placeholder).width <= field.clientWidth
    })
    assert.ok(fits, `username placeholder fits at ${width}px`)
    const repo = await page.getByRole('link', { name: 'GitHub repository' }).boundingBox()
    assert.ok(repo.x + repo.width <= width, `links stay on screen at ${width}px`)
  }
}

async function shortWindow(page) {
  await page.setViewportSize({ width: 960, height: 600 })
  await page.goto(base + '?example=legacy&theme=sakura')
  await page.locator('.chronicle-open').click()
  await button(page, 'View all achievements').click()
  await button(page, 'Find Scroll archive on the map').click()
  const archive = await page.locator('.pin').boundingBox()
  const note = await page.locator('#landmark').boundingBox()
  assert.ok(
    archive.x < 480 ? note.x > archive.x + archive.width : note.x + note.width < archive.x,
    'The note moves to the side opposite the archive',
  )
}

async function picker(page) {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto(base + '?example=legacy&theme=neon')
  const map = page.locator('.map canvas')
  await map.waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForFunction(
    () => document.querySelector('.map canvas').getBoundingClientRect().width === 1120,
  )
  const bounds = await map.boundingBox()
  assert.equal(bounds.height, 604)
  const header = await page.locator('.theme-switch').boundingBox()
  const dock = await page.locator('.dock').boundingBox()
  assert.ok(bounds.y >= header.y + header.height + 3)
  assert.ok(dock.y >= bounds.y + bounds.height)
  await page.locator('.chronicle-open').click()
  await button(page, 'View all achievements').click()
  await button(page, 'Find Data archive on the map').click()
  const note = await page.locator('#landmark').boundingBox()
  const tools = await page.locator('.tools').boundingBox()
  assert.ok(note.x + note.width + 10 <= tools.x, 'The note clears the zoom controls')
  await page.keyboard.press('Escape')
  const picker = page.locator('.selection')
  await picker.click()
  const cards = page.locator('.landscapes canvas')
  await page.waitForFunction(() => {
    const previews = Array.from(document.querySelectorAll('.landscapes canvas'))
    return (
      previews.length === 4 &&
      previews.every((c) =>
        c
          .getContext('2d')
          .getImageData(0, 0, c.width, c.height)
          .data.some((v) => v),
      )
    )
  })
  assert.equal(new Set(await cards.evaluateAll((list) => list.map((c) => c.toDataURL()))).size, 4)
  const addresses = () =>
    page
      .locator('.site')
      .evaluateAll((list) =>
        list.map((b) => [
          b.style.left,
          b.style.top,
          b.getAttribute('aria-label').split(', ').slice(1),
        ]),
      )
  const before = await addresses()
  await button(page, 'Amber Dunes').press('Enter')
  await page.locator('dialog').waitFor({ state: 'hidden' })
  assert.equal(new URL(page.url()).searchParams.get('biome'), 'dunes')
  assert.deepEqual(await addresses(), before)
  await picker.click()
  assert.equal(await button(page, 'Amber Dunes').getAttribute('aria-pressed'), 'true')
  const option = (name) => page.locator('.examples button').filter({ hasText: name })
  assert.equal(await page.locator('.examples button').count(), 12)
  assert.match(await option('Release day').innerText(), /10 pts/)
  assert.match(await option('Every Friday').innerText(), /990 pts/)
  await option('Release day').click()
  await page.locator('.chronicle-open').filter({ hasText: 'Homestead' }).waitFor()
  assert.equal(await page.locator('.stat b').first().innerText(), '20,000')
  await picker.click()
  await page.waitForFunction(() => {
    const tiles = Array.from(document.querySelectorAll('.examples canvas'))
    return (
      tiles.length === 12 &&
      tiles.every((c) =>
        c
          .getContext('2d')
          .getImageData(0, 0, c.width, c.height)
          .data.some((v) => v),
      )
    )
  })
  const thumbnails = await page
    .locator('.examples canvas')
    .evaluateAll((list) => list.map((c) => c.toDataURL()))
  assert.equal(new Set(thumbnails).size, 12)
  await option('Every Friday').click()
  await page.locator('.chronicle-open').filter({ hasText: 'Township' }).click()
  await page.getByRole('button', { name: /^Collection/ }).click()
  await button(page, 'Find Mecha dragon on the map').click()
  assert.equal(await page.locator('.note-title strong').innerText(), 'Mecha dragon')
  assert.equal(new URL(page.url()).searchParams.get('theme'), 'neon')
}

async function switchSkins(page) {
  await page.goto(base + '?example=steady&theme=sakura')
  const selected = page.locator('.theme-switch button[aria-pressed=true]')
  const image = () => page.locator('.map canvas').evaluate((c) => c.toDataURL())
  const stats = () => page.locator('.stats').innerText()
  const trophy = page.locator('.note-title strong')
  const active = page.locator('.detail')
  const transform = () => page.locator('.map').getAttribute('style')
  await page.locator('.map canvas').waitFor()
  await page.evaluate(() => document.fonts.ready)
  assert.equal(await selected.getAttribute('aria-label'), 'Sakura')
  const initial = await image()
  const totals = await stats()
  await button(page, 'Zoom in').click()
  const zoom = await transform()
  await button(page, 'Sakura').focus()
  await page.keyboard.press('ArrowRight')
  assert(await focused(button(page, 'Neon')))
  assert.equal(await selected.getAttribute('aria-label'), 'Neon')
  assert.equal(await transform(), zoom)
  assert.equal(await stats(), totals)
  assert.notEqual(await image(), initial)
  assert.equal(new URL(page.url()).searchParams.get('example'), 'steady')
  assert.equal(new URL(page.url()).searchParams.get('theme'), 'neon')
  await page.locator('.chronicle-open').click()
  await button(page, 'View all achievements').click()
  assert.equal(await page.locator('.entry').count(), 22)
  await button(page, 'Find Mecha dragon on the map').waitFor()
  await button(page, 'Find Light bridge on the map').click()
  await page.locator('.pin').waitFor()
  assert.equal(await trophy.innerText(), 'Light bridge')
  await page.locator('.award-day').click()
  const day = await active.innerText()
  const earned = await page.locator('.award-day').innerText()
  await button(page, 'Sakura').click()
  assert.equal(await trophy.innerText(), 'Vermilion bridge')
  assert.equal(await active.innerText(), day)
  assert.equal(await page.locator('.award-day').innerText(), earned)
  assert.equal(await image(), initial)
  await button(page, 'Sakura').focus()
  await page.keyboard.press('Home')
  assert.equal(await trophy.innerText(), 'Stone bridge')
  assert.equal(await active.innerText(), day)
  await page.keyboard.press('End')
  assert.equal(await trophy.innerText(), 'Light bridge')
  await page.goto(base + '?theme=meadow')
  await button(page, 'Meadow').waitFor()
  assert.equal(await selected.getAttribute('aria-label'), 'Meadow')
  await page.goto(base)
  assert.equal(await selected.getAttribute('aria-label'), 'Neon')
}

async function themeRecord(page) {
  let requests = 0
  const ready = Promise.withResolvers()
  const pending = Promise.withResolvers()
  await page.route('**/api/calendar?*', async (route) => {
    requests++
    pending.resolve()
    await ready.promise
    const days = Array.from({ length: 365 }, (_, i) => ({
      date: new Date(Date.UTC(2025, 0, 1 + i)).toISOString().slice(0, 10),
      count: i % 7 === 2 ? 1 : 0,
    }))
    await route.fulfill({ json: { login: 'valley-test', days } })
  })
  await page.goto(base + '?user=valley-test')
  await pending.promise
  await button(page, 'Sakura').tap()
  ready.resolve()
  await page.getByText('GitHub world', { exact: true }).waitFor()
  const params = new URL(page.url()).searchParams
  assert.equal(params.get('user'), 'valley-test')
  assert.equal(params.get('theme'), 'sakura')
  const pixels = () => page.locator('.map canvas').evaluate((c) => c.toDataURL())
  const initial = await pixels()
  await button(page, 'Export').click()
  await button(page, 'Download files').click()
  const customize = page.getByText('Personalize your valley', { exact: true })
  await customize.focus()
  await page.keyboard.press('Enter')
  const select = (name, value) => page.getByRole('combobox', { name }).selectOption(value)
  await select('Crest', { index: 1 })
  await select('Time of day', 'night')
  await select('Hilltop landmark', 'belfry')
  await select('Companion', 'fox')
  await page.getByRole('textbox', { name: 'Valley name' }).fill('Moon Bay')
  await select('Earned title', 'The Dragonkeeper')
  await page.getByRole('textbox', { name: 'Motto' }).fill('Every Friday')
  const snippet = await page.locator('code.snippet').textContent()
  assert.match(snippet, /Moon Bay.*Every Friday/)
  assert.doesNotMatch(snippet, /The Dragonkeeper/)
  await page.keyboard.press('Escape')
  const expected = await pixels()
  assert.notEqual(expected, initial)
  assert.equal(new URL(page.url()).searchParams.size, 2)
  await page.locator('.chronicle-open').click()
  await button(page, 'History').click()
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    button(page, 'Save a copy').click(),
  ])
  assert.equal(file.suggestedFilename(), 'valley-test-valley-sakura.json')
  const buffer = await readFile(await file.path())
  assert.equal(JSON.parse(buffer).theme, 'sakura')
  const saved = JSON.parse(buffer)
  assert.equal(saved.view, 2025)
  const personal = saved.islands[2025]
  assert.equal(personal.name, 'Moon Bay')
  assert.equal(personal.motto, 'Every Friday')
  assert.equal(personal.light, 'night')
  assert.equal(personal.companion, 'fox')
  assert.equal(personal.focal, 'belfry')
  assert.ok(personal.crest)
  await page.keyboard.press('Escape')
  await button(page, 'Neon').tap()
  assert.notEqual(await pixels(), expected)
  await page.locator('.selection').click()
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'test.json', mimeType: 'application/json', buffer })
  await page.getByText('Imported world', { exact: true }).waitFor()
  assert.equal(await button(page, 'Sakura').getAttribute('aria-pressed'), 'true')
  assert.equal(await pixels(), expected)
  assert.equal(requests, 1)
  await button(page, 'Export').click()
  assert.equal(await button(page, 'Live README').count(), 0)
  await customize.click()
  await button(page, 'Reset style').click()
  await page.keyboard.press('Escape')
  assert.equal(await pixels(), initial)
  await page.goto(base)
  assert.equal(await button(page, 'Neon').getAttribute('aria-pressed'), 'true')
}

async function liveReadme(page) {
  const days = Array.from({ length: 365 }, (_, i) => ({
    date: new Date(Date.UTC(2025, 0, i + 1)).toISOString().slice(0, 10),
    count: 1,
  }))
  await page.route('**/api/calendar?*', (route) =>
    route.fulfill({ json: { login: 'valley-test', days } }),
  )
  await page.route('**/api/valley?*', (route) => route.fulfill({ path: 'public/cottage.png' }))
  await page.goto(base + '?user=valley-test&theme=neon')
  await page.getByText('GitHub world', { exact: true }).waitFor()
  await button(page, 'Export').click()
  const destinations = page.getByRole('group', { name: 'Export destination' })
  const labels = await destinations.getByRole('button').allTextContents()
  assert.deepEqual(
    labels.map((label) => label.trim()),
    ['Live README', 'Download files'],
  )
  assert.equal(await button(page, 'Live README').getAttribute('aria-pressed'), 'true')
  assert.equal(await button(page, 'Download files').getAttribute('aria-pressed'), 'false')
  assert.equal(await page.locator('.playback').count(), 0)
  const copy = button(page, 'Copy live Markdown')
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text) => {
          window.copiedMarkdown = text
        },
      },
    })
  })
  await copy.click()
  await button(page, 'Copied').waitFor()
  const copied = await page.evaluate(() => window.copiedMarkdown)
  assert.match(copied, /^\[!\[.*\]\(https:\/\/.+\)\]\(https:\/\/.+\)$/)
  await button(page, 'Download files').click()
  await page.getByText('Personalize your valley', { exact: true }).click()
  await page.getByRole('textbox', { name: 'Motto' }).fill('Local only')
  await button(page, 'Live README').press('Enter')
  assert.equal(await button(page, 'Still PNG').getAttribute('aria-pressed'), 'true')
  await page.locator('.live-preview img').waitFor()
  const snippet = page.locator('code.snippet')
  const markdown = await snippet.textContent()
  assert.equal(markdown, copied)
  assert.match(
    markdown,
    /https:\/\/[^/]+\/api\/valley\?username=valley-test&theme=neon&style=evolution&format=png/,
  )
  assert.doesNotMatch(markdown, /Local only|365|localhost|127\.0\.0\.1/)
  assert.equal(
    await page.locator('.live-preview img').getAttribute('src'),
    '/api/valley?username=valley-test&theme=neon&style=evolution&format=png',
  )
  await button(page, 'Adventurer Card').click()
  await button(page, 'GIF · 12 FPS').click()
  const full = await snippet.textContent()
  assert.match(full, /style=card&format=gif\)/)
  await button(page, 'GIF · 6 FPS').click()
  assert.equal(await snippet.textContent(), full.replace('format=gif', 'format=gif&fps=6'))
  assert.equal(
    await page.locator('.live-preview img').getAttribute('src'),
    '/api/valley?username=valley-test&theme=neon&style=card&format=gif&fps=6',
  )
  await page.getByRole('checkbox', { name: 'Include a still for reduced motion' }).check()
  const pair = await snippet.textContent()
  assert.match(pair, /style=card&amp;format=gif&amp;fps=6"/)
  assert.match(pair, /style=card&amp;format=png"/)
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async () => {
          throw Error()
        },
      },
    })
  })
  await button(page, 'Copy live Markdown').click()
  await snippet.waitFor({ state: 'visible' })
  assert.equal(
    await page.locator('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth),
    true,
  )
  await button(page, 'Download files').click()
  assert.match(await snippet.textContent(), /Local only/)
  await page.keyboard.press('Escape')
  await page.goto(base)
  await button(page, 'Export').click()
  assert.equal(await button(page, 'Live README').count(), 0)
  await page.keyboard.press('Escape')
  await page.locator('.selection').click()
  await page.locator('.saved button').filter({ hasText: '@valley-test' }).click()
  await page.getByText('Saved world', { exact: true }).waitFor()
  await page.locator('.selection').click()
  await button(page, 'Glowcap Grove').click()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await button(page, 'Export').click()
  assert.equal(await button(page, 'Live README').getAttribute('aria-pressed'), 'true')
  assert.equal(await button(page, 'GIF · 12 FPS').getAttribute('aria-pressed'), 'true')
  assert.match(
    await snippet.textContent(),
    /username=valley-test&theme=.+&style=evolution&format=gif&biome=glow/,
  )
}

for (const engine of [chromium, webkit]) {
  test(engine.name(), async (t) => {
    const browser = await engine.launch()
    t.after(() => browser.close())
    async function check(title, action, phone = false, density = 1) {
      await t.test(title, async (t) => {
        const page = await browser.newPage({
          reducedMotion: 'reduce',
          hasTouch: phone,
          deviceScaleFactor: density,
          viewport:
            density === 3
              ? { width: 390, height: 844 }
              : phone
                ? { width: 320, height: 568 }
                : { width: 1360, height: 840 },
        })
        t.after(() => page.close())
        page.setDefaultTimeout(8000)
        const errors = []
        page.on('pageerror', (error) => errors.push(error.message))
        await page.route('**/api/**', (route) => route.abort())
        await action(page)
        assert.deepEqual(errors, [])
      })
    }
    await check(
      'open public handles on Live README, copy in one click and keep local choices private',
      liveReadme,
      true,
    )
    await check('retry after two missing atlas responses', recover, true)
    await check('tap all landmarks at minimum zoom', visitSites, true)
    await check(
      'tap all landmarks on a dense screen at 1:1',
      (page) => visitSites(page, true),
      true,
      3,
    )
    await check('match every opaque pixel on a high-density phone at fit and 1:1', pixels, true, 3)
    await check('preserve keyboard selection and return focus after dialogs', keyboard)
    await check(
      'sail between ten demo islands by keyboard and keep the selected date across themes',
      demoIslands,
    )
    await check('add, revisit and export independent islands across New Year', archipelago, true)
    await check('keep a castle through a quiet year and scrub its history', chronicle)
    await check('visit a bridge from the Chronicle and inspect the day it was earned', pin, true)
    await check('invite visitors and open Evolution on the completed valley', invitation, true)
    await check('seek the dragon and lantern finales out of order on phones', replays, true, 3)
    await check('keep header controls clear of the logo at responsive breakpoints', headerSpacing)
    await check('keep landmark notes clear of small islands in short windows', shortWindow)
    await check('keep cutouts available and retry an unavailable sky', missingSky)
    await check(
      'fit 2× on a laptop and compare a single burst with every Friday in the picker',
      picker,
    )
    await check('keep zoom, selected trophy, date and active day when switching skins', switchSkins)
    await check(
      'change theme during a lookup and reopen a themed file without refetching',
      themeRecord,
      true,
      3,
    )
    for (const theme of ['meadow', 'sakura', 'neon']) {
      await check('match every 3×3 block in the ' + theme + ' PNG with the preview', (page) =>
        embed(page, theme),
      )
    }
    await check(
      'switch themes and build a reduced motion ZIP offline, then open both images',
      reducedEmbed,
      true,
    )
  })
}
