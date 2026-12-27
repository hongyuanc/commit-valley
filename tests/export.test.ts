import { describe, expect, it, vi } from 'vitest'
import { FPS, LOOP } from '../src/render/ambient'
import { embed } from '../src/export/format'
import { changes, delay, expand, renderFrames } from '../src/export/frames'

describe('image exports', () => {
  it.each(['gif', 'png', 'svg'] as const)(
    'links the downloaded %s file beside the README',
    (ext) => {
      const { filename, markdown } = embed(ext)
      expect(filename).toBe('commit-valley.' + ext)
      expect(markdown).toBe('![My Commit Valley](./' + filename + ')')
    },
  )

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

  it('leaves the SVG landscape untouched and only stores differences in the overlay', () => {
    const current = Uint32Array.of(0x8899aaff, 0x112233ff, 0, 0xffffff99)
    const base = Uint32Array.of(0x8899aaff, 0x11223300, 0, 0)
    changes(current, base)
    expect([...current]).toEqual([0, 0x112233ff, 0, 0xffffff99])
    expect(base[0]).toBe(0x8899aaff)
  })

  it('stops rendering when the dialog closes', async () => {
    const controller = new AbortController()
    const draw = vi.fn(() => controller.abort())
    const job = { signal: controller.signal, progress: vi.fn() }
    await expect(renderFrames(job, FPS, draw)).rejects.toMatchObject({ name: 'AbortError' })
    expect(draw).toHaveBeenCalledTimes(1)
  })
})
