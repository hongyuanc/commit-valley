import { useMemo } from 'react'
import { dragonFrame } from '../art/dragons'
import { townhouse } from '../render/townhouses'
import type { Theme } from '../world/themes'
import { useTheme } from './Theme'
import { art, emblems, inks } from '../art/symbols'
import { frames, type Sprite } from '../art/atlas'
import { sheetFor, sheets } from '../render/artwork'

export function Mini({ kind, size = 40, skin }: { kind: Sprite; size?: number; skin?: Theme }) {
  const theme = useTheme()
  const appearance = skin ?? theme
  const image = kind === 'dragon' ? sheets[appearance].dragons : sheetFor(kind, appearance)
  const custom = useMemo(() => {
    const sprite = townhouse(kind, appearance)
    return sprite && { src: sprite.toDataURL(), width: sprite.width, height: sprite.height }
  }, [kind, appearance])
  const [x, y, width, height] =
    kind === 'dragon'
      ? dragonFrame(appearance, 1, 0)
      : custom
        ? [0, 0, custom.width, custom.height]
        : frames[kind]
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
        <image
          href={custom?.src ?? image.src}
          width={custom?.width ?? image.naturalWidth}
          height={custom?.height ?? image.naturalHeight}
        />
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
