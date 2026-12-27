import { frames } from '../art/atlas'
import { HEIGHT, WIDTH, type World } from '../world/model'

export function screenX(world: World, x: number) {
  return world.mirrored ? WIDTH - x : x
}

/** Center generous touch targets on the artwork. Separate neighboring targets on
 * small screens along their least-overlapping axis without moving the sprites. */
export function targets(world: World, w: number, h: number) {
  const locations = world.sites.map((site) => {
    const [, , sw, sh] = frames[site.kind]
    return {
      site,
      x: (screenX(world, site.at[0]) / WIDTH) * w,
      y: ((site.at[1] - sh / 2) / HEIGHT) * h,
      width: Math.max(25, (sw / WIDTH) * w),
      height: Math.max(25, (sh / HEIGHT) * h),
    }
  })
  if (w < WIDTH) {
    for (let pass = 0; pass < 10; pass++) {
      let clear = true
      for (let i = 0; i < locations.length; i++) {
        const a = locations[i]
        for (let j = i + 1; j < locations.length; j++) {
          const b = locations[j]
          const dx = (a.width + b.width) / 2 + 1 - Math.abs(a.x - b.x)
          const dy = (a.height + b.height) / 2 + 1 - Math.abs(a.y - b.y)
          if (dx <= 0 || dy <= 0) continue
          const axis = dx < dy ? 'x' : 'y'
          const shift = ((Math.min(dx, dy) + 0.2) / 2) * (a[axis] < b[axis] ? -1 : 1)
          a[axis] += shift
          b[axis] -= shift
          clear = false
        }
      }
      if (clear) break
    }
  }
  return locations
}
