type Trace = { x: number; y: number; d: string }
export type Paths = Map<number, string>

/** Trace each row with one-pixel strokes, grouped by RGBA. The SVG offsets
 * strokes half a pixel vertically so both edges land on pixel boundaries. */
export function trace(image: Pick<ImageData, 'width' | 'height' | 'data'>): Paths {
  const { width, height, data } = image
  const paths = new Map<number, Trace>()
  for (let y = 0; y < height; y++) {
    let x = 0
    while (x < width) {
      const i = (y * width + x) * 4
      if (!data[i + 3]) {
        x++
        continue
      }
      const color = ((data[i] << 24) | (data[i + 1] << 16) | (data[i + 2] << 8) | data[i + 3]) >>> 0
      const start = x++
      while (x < width) {
        const j = (y * width + x) * 4
        if (
          data[j] !== data[i] ||
          data[j + 1] !== data[i + 1] ||
          data[j + 2] !== data[i + 2] ||
          data[j + 3] !== data[i + 3]
        )
          break
        x++
      }
      const line = paths.get(color) ?? { x: 0, y: 0, d: '' }
      const absolute = 'M' + start + ' ' + y
      const relative = 'm' + (start - line.x) + ' ' + (y - line.y)
      line.d +=
        (line.d && relative.length < absolute.length ? relative : absolute) + 'h' + (x - start)
      line.x = x
      line.y = y
      paths.set(color, line)
    }
  }
  return new Map(Array.from(paths, ([c, path]) => [c, path.d]))
}

export function path(color: number, d: string, animation = '') {
  const rgb = (color >>> 8).toString(16).padStart(6, '0')
  const alpha = color & 255
  const opacity = alpha === 255 ? '' : ` stroke-opacity="${(alpha / 255).toFixed(3)}"`
  return (
    `<path stroke="#${rgb}"${opacity} d="${d}"` + (animation ? '>' + animation + '</path>' : '/>')
  )
}

/** The sails repeat every quarter-turn, for example. Keep just one full
 * period for a color when the whole sequence repeats exactly. */
export function cycle(values: string[]) {
  for (let n = 1; n <= values.length / 2; n++) {
    if (values.length % n) continue
    if (values.every((v, i) => v === values[i % n])) return values.slice(0, n)
  }
  return values
}

/** Skip repeated frames for slower elements such as grazing sheep. An explicit
 * key time holds each step until its successor, including the last step. */
export function steps(frames: string[], fps: number) {
  const values = cycle(frames)
  if (values.length < 2) return ''
  const ticks: number[] = []
  const changes = values.filter((d, i) => {
    if (i > 0 && d === values[i - 1]) return false
    ticks.push(Number((i / values.length).toFixed(7)))
    return true
  })
  const compact = `keyTimes="${ticks.join(';')}" values="${changes.join(';')}"`
  const full = `values="${values.join(';')}"`
  return `<animate attributeName="d" dur="${values.length / fps}s" repeatCount="indefinite" calcMode="discrete" ${compact.length < full.length ? compact : full}/>`
}
