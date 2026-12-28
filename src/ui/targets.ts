import { siteHeight } from '../world/skyline'
import { frames } from '../art/atlas'
import { HEIGHT, WIDTH, type World } from '../world/model'
import { clamp } from './Camera'

export function screenX(world: World, x: number) {
  return world.mirrored ? WIDTH - x : x
}

const touch = 24
const guard = 2

/** Give each pair a shared boundary along its better separated axis. If three
 * small buildings are packed together, allow extra reach into the gaps, but
 * always reserve the actual center of each sprite for that building. */
function span(center: number, size: number) {
  let lo = -Infinity,
    hi = Infinity,
    before = -Infinity,
    after = Infinity
  function limit(other: number, separation: number) {
    const edge = center + separation * size
    if (separation < 0) {
      lo = Math.max(lo, edge)
      before = Math.max(before, other + guard)
    } else {
      hi = Math.min(hi, edge)
      after = Math.min(after, other - guard)
    }
  }
  function fit() {
    // At 1:1 a high-density display can fit the whole map into 140 CSS
    // pixels. Keep even the button center inside its own reserved area.
    const shift = guard - 1
    if (hi - lo < touch || Math.min(center - lo, hi - center) + shift < touch / 2) {
      lo = before
      hi = after
    }
    const reach = Math.min(center - lo, hi - center) + shift
    const length = Math.min(hi - lo, size, 2 * reach)
    return [clamp(center, lo + length / 2, hi - length / 2), length] as const
  }
  return { limit, fit }
}

export function targets(world: World, w: number, h: number) {
  if (w <= 0 || h <= 0) return []
  const anchors = world.sites.map((site) => {
    const [, , sw, sh] = frames[site.kind]
    return {
      site,
      x: (screenX(world, site.at[0]) / WIDTH) * w,
      y: ((site.at[1] - sh / 2) / HEIGHT) * h,
      width: Math.max(touch, (sw / WIDTH) * w),
      height: Math.max(touch, (sh / HEIGHT) * h),
    }
  })

  return anchors.map((a) => {
    const horizontal = span(a.x, a.width)
    const vertical = span(a.y, a.height)
    for (const b of anchors) {
      if (a === b) continue
      const dx = (b.x - a.x) / (a.width + b.width)
      const dy = (b.y - a.y) / (a.height + b.height)
      if (Math.abs(dx) > Math.abs(dy)) horizontal.limit(b.x, dx)
      else vertical.limit(b.y, dy)
    }
    const [x, width] = horizontal.fit()
    const [y, height] = vertical.fit()
    // Keep the original landing and all neighboring button centers. Only
    // extend the hit area into empty sky above the main roof.
    const roof = ((a.site.at[1] - siteHeight(world, a.site)) * h) / HEIGHT
    const extra = a.site === world.sites[0] ? Math.max(0, y - height / 2 - roof) : 0
    return { site: a.site, x, y: y - extra / 2, width, height: height + extra }
  })
}
