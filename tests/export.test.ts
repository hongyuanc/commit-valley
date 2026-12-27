import { describe, expect, it, vi } from 'vitest'
import { FPS, LOOP } from '../src/render/ambient'
import { choices, details, embed } from '../src/export/format'
import { cycle, path, steps, trace } from '../src/export/paths'
import { delay, expand, renderFrames } from '../src/export/frames'

describe('image exports', () => {
  it.each(['gif', 'png', 'svg'] as const)(
    'links the downloaded %s file beside the README',
    (ext) => {
      const { filename, markdown } = embed(ext)
      expect(filename).toBe('commit-valley.' + ext)
      expect(markdown).toBe('![My Commit Valley](./' + filename + ')')
    },
  )

  it('assigns a distinct adjacent filename and size to every supported presentation', () => {
    const all = Object.entries(choices).flatMap(([style, formats]) =>
      formats.map((format) => {
        const key = style as keyof typeof choices
        const { filename, markdown } = embed(format, key)
        expect(markdown).toContain('(./' + filename + ')')
        expect(details(key, format).size).toMatch(/^\d+ × \d+$/)
        return filename
      }),
    )
    expect(all).toEqual([
      'commit-valley.gif',
      'commit-valley.png',
      'commit-valley.svg',
      'commit-valley-card.gif',
      'commit-valley-card.png',
      'commit-valley-evolution.gif',
    ])
  })

  it('packages a motion-aware image pair for every animation, leaving single PNGs alone', () => {
    const names = new Set<string>()
    for (const style of ['world', 'card', 'evolution'] as const) {
      for (const format of choices[style]) {
        const plain = embed(format, style)
        const bundle = embed(format, style, true)
        if (format === 'png') {
          expect(bundle).toEqual(plain)
          continue
        }
        expect(bundle.filename).toMatch(/-readme\.zip$/)
        expect(bundle.still).toMatch(/-still\.png$/)
        expect(bundle.markdown).toContain(
          'media="(prefers-reduced-motion: reduce)" srcset="./' + bundle.still + '"',
        )
        expect(bundle.markdown).toContain('<img src="./' + plain.filename + '"')
        names.add(bundle.filename)
        names.add(bundle.still!)
      }
    }
    expect(names.size).toBe(8)
  })

  it('can save all three sets of images and README pairs in one directory', () => {
    const filenames: string[] = []
    for (const skin of ['meadow', 'sakura', 'neon'] as const) {
      for (const style of ['world', 'card', 'evolution'] as const) {
        for (const format of choices[style]) {
          const plain = embed(format, style, false, skin)
          if (skin !== 'meadow') {
            expect(plain.image).toContain('commit-valley-' + skin)
            expect(plain.markdown.toLowerCase()).toContain(' · ' + skin + ']')
          }
          filenames.push(plain.image)
          if (format === 'png') continue
          const pair = embed(format, style, true, skin)
          expect(pair.image).toBe(plain.image)
          expect(pair.markdown).toContain('src="./' + plain.image + '"')
          expect(pair.markdown).toContain('srcset="./' + pair.still + '"')
          filenames.push(pair.filename, pair.still!)
        }
      }
    }
    expect(new Set(filenames).size).toBe(42)
    expect(filenames).toHaveLength(42)
  })

  it('enlarges each source pixel exactly and only skips unchanged pixels', () => {
    const frame = Uint8Array.of(6, 0, 1, 4)
    const first = expand(frame, undefined, 2, 255)
    expect([...first]).toEqual([6, 6, 0, 0, 6, 6, 0, 0, 1, 1, 4, 4, 1, 1, 4, 4])
    const delta = expand(Uint8Array.of(2, 0, 1, 0), frame, 2, 255)
    expect([...delta]).toEqual([2, 2, 255, 255, 2, 2, 255, 255, 255, 255, 0, 0, 255, 255, 0, 0])
  })

  it('preserves the scene duration in GIF centiseconds without dropping a frame', async () => {
    const times: number[] = []
    const job = { signal: new AbortController().signal, progress: vi.fn() }
    await renderFrames(job, FPS, (i, t) => {
      times[i] = t
    })
    expect(times).toHaveLength(FPS * LOOP)
    let elapsed = 0
    for (const [i, time] of times.entries()) {
      expect(Math.abs(time * 1000 - elapsed)).toBeLessThanOrEqual(5)
      elapsed += delay(i, FPS)
    }
    expect(elapsed).toBe(LOOP * 1000)
  })

  it('draws exact SVG runs, splitting at line breaks and skipping transparent pixels', () => {
    const red = [224, 4, 2, 255],
      blue = [11, 12, 180, 128],
      clear = [0, 0, 0, 0]
    const pixels = [red, red, clear, blue, blue, clear, clear, red]
    const paths = trace({ width: 4, height: 2, data: new Uint8ClampedArray(pixels.flat()) })
    expect(paths.size).toBe(2)
    expect(paths.get(0xe00402ff)).toBe('M0 0h2M3 1h1')
    expect(paths.get(0x0b0cb480)).toBe('M3 0h1M0 1h1')
    expect(path(0x0b0cb480, 'M0 0h1')).toBe(
      '<path stroke="#0b0cb4" stroke-opacity="0.502" d="M0 0h1"/>',
    )
  })

  it('keeps the visible frame without requiring animation support', () => {
    const d = 'M10 2h3'
    const animation = steps([d, 'M0 0', d, 'M0 0'], 4)
    expect(animation).toContain('dur="0.5s"')
    expect(animation).toContain('calcMode="discrete"')
    expect(path(0x112233ff, d, animation)).toContain('d="M10 2h3"><animate')
    expect(steps([d, d, d], 3)).toBe('')
    expect(cycle(['a', 'b', 'a'])).toEqual(['a', 'b', 'a'])
  })
  it('preserves the duration of held animation steps', () => {
    const frames = Array.from({ length: 48 }, (_, i) => (i < 12 ? 'M0 0' : 'M240 12h3'))
    const animation = steps(frames, 12)
    expect(animation).toContain('keyTimes="0;0.25" values="M0 0;M240 12h3"')
    expect(animation).toContain('dur="4s"')
  })

  it('stops rendering when the dialog closes', async () => {
    const controller = new AbortController()
    const draw = vi.fn(() => controller.abort())
    const job = { signal: controller.signal, progress: vi.fn() }
    await expect(renderFrames(job, FPS, draw)).rejects.toMatchObject({ name: 'AbortError' })
    expect(draw).toHaveBeenCalledTimes(1)
  })
})
