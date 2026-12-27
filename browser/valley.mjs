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
  await compare(2)
  await button(page, '1:1 native pixels').click()
  await compare(1)
  await page.locator('.viewport').focus()
  await page.keyboard.press('+')
  await compare(2)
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
  await chronicle.filter({ hasText: 'Flourishing Valley' }).click()
  await button(page, 'History').click()
  assert.match(await page.locator('dialog').innerText(), /0 contributions · 0 active days/)
  await button(page, 'Overview').click()
  await button(page, 'Watch it grow').click()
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

async function embed(page) {
  await page.goto(base)
  await button(page, 'Export').click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    button(page, 'Download PNG').click(),
  ])
  const file = download.suggestedFilename()
  assert.equal(file, 'commit-valley.png')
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
  await button(page, 'Export').click()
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
    await check('keep a castle through a quiet year and scrub its history', chronicle)
    await check('visit a bridge from the Chronicle and inspect the day it was earned', pin, true)
    await check('keep cutouts available and retry an unavailable sky', missingSky)
    await check('decode the README PNG and compare every 3×3 block with the original pixel', embed)
    await check('pick the correct image from the optional reduced motion ZIP', reducedEmbed, true)
  })
}
