import { useTheme } from './Theme'
import { crest } from '../art/crest'
import type { Identity } from '../world/identity'

export function Crest({ value, scale = 2 }: { value: Identity; scale?: number }) {
  const paths: Record<string, string> = {}
  crest(
    value,
    (x, y, color) => {
      paths[color] = (paths[color] ?? '') + 'M' + x + ' ' + y + 'h1v1h-1Z'
    },
    useTheme(),
  )
  return (
    <svg
      className="crest"
      width={17 * scale}
      height={20 * scale}
      viewBox="0 0 17 20"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      {Object.entries(paths).map(([color, d]) => (
        <path key={color} fill={color} d={d} />
      ))}
    </svg>
  )
}
