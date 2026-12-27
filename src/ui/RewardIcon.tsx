import { useTheme } from './Theme'
import { motifs, paintedIcon, type Painted } from './naming'
import { useLayoutEffect, useRef } from 'react'
import type { Reward } from '../world/progression'
import { grazing } from '../render/pasture'
import { drawFarm } from '../render/timber'
import { drawBridge, frontRail } from '../render/bridges'
import { Mini } from './icons'

function PaintedIcon({ id }: { id: Painted }) {
  const theme = useTheme()
  const ref = useRef<HTMLCanvasElement>(null)
  const side = id === 'sheep' ? 18 : 44
  useLayoutEffect(() => {
    const p = ref.current!.getContext('2d')!
    p.clearRect(0, 0, side, side)
    if (id === 'sheep') grazing(p, [[8, 12]], 3, theme)
    else if (id === 'garden' || id === 'wheat')
      drawFarm(
        p,
        { at: [22, 25], size: 10, crop: id === 'wheat' ? 'wheat' : 'greens' },
        true,
        theme,
      )
    else {
      const crossing = {
        from: [5, 17],
        to: [38, 33],
        style: 'arch',
        surface: id === 'stone' ? 'stone' : 'timber',
      } as const
      drawBridge(p, crossing, theme)
      frontRail(p, crossing, theme)
    }
  }, [id, side, theme])
  return <canvas aria-hidden="true" ref={ref} width={side} height={side} />
}

export function RewardIcon({ id }: { id: Reward }) {
  return paintedIcon(id) ? <PaintedIcon id={id} /> : <Mini size={40} kind={motifs[id]} />
}
