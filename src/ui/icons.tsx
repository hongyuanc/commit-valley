import { art, palette } from '../art/symbols'
import { frames, type Sprite } from '../art/atlas'
import { sheetFor } from '../render/artwork'

export function Mini({ kind, size = 40 }: { kind: Sprite; size?: number }) {
  const [x, y, width, height] = frames[kind]
  const image = sheetFor(kind)
  const side = Math.max(width, height)
  return (
    <svg
      className="mini"
      width={size}
      height={size}
      viewBox={'0 0 ' + side + ' ' + side}
      aria-hidden="true"
    >
      <svg
        x={(side - width) / 2}
        y={(side - height) / 2}
        width={width}
        height={height}
        viewBox={[x, y, width, height].join(' ')}
        overflow="hidden"
      >
        <image href={image.src} width={image.naturalWidth} height={image.naturalHeight} />
      </svg>
    </svg>
  )
}

export function Pixel({ name, size = 24 }: { name: keyof typeof art; size?: number }) {
  const rows = art[name]
  const paths: Record<string, string> = {}
  rows.forEach((row, y) =>
    Array.from(row).forEach((c, x) => {
      if (c !== ' ') paths[c] = (paths[c] ?? '') + 'M' + x + ' ' + y + 'h1v1h-1Z'
    }),
  )
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox={'0 0 16 ' + rows.length}
      shapeRendering="crispEdges"
    >
      {Object.entries(paths).map(([c, d]) => (
        <path key={c} fill={palette[c]} d={d} />
      ))}
    </svg>
  )
}
