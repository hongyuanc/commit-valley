import { useMemo } from 'react'
import { townhouse } from '../render/townhouses'
import type { Theme } from '../world/themes'
import { useTheme } from './Theme'
import { art, emblems, inks } from '../art/symbols'
import { frames, type Sprite } from '../art/atlas'
import { sheetFor } from '../render/artwork'

export function Mini({ kind, size = 40, skin }: { kind: Sprite; size?: number; skin?: Theme }) {
  const [x, y, width, height] = frames[kind]
  const theme = useTheme()
  const image = sheetFor(kind, skin ?? theme)
  const side = Math.max(width, height)
  const house = useMemo(() => townhouse(kind, skin ?? theme)?.toDataURL(), [kind, skin, theme])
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
        viewBox={[house ? 0 : x, house ? 0 : y, width, height].join(' ')}
        overflow="hidden"
      >
        {house ? (
          <image href={house} width={width} height={height} />
        ) : (
          <image href={image.src} width={image.naturalWidth} height={image.naturalHeight} />
        )}
      </svg>
    </svg>
  )
}

export function Pixel({ name, size = 24 }: { name: keyof typeof art; size?: number }) {
  const theme = useTheme()
  const rows = name === 'leaf' && theme !== 'meadow' ? emblems[theme] : art[name]
  const colors = inks[theme]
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
        <path key={c} fill={colors[c]} d={d} />
      ))}
    </svg>
  )
}
