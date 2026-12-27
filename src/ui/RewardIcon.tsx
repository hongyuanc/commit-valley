import { useLayoutEffect, useRef } from 'react'
import type { Sprite } from '../art/atlas'
import type { Reward } from '../world/progression'
import { grazing } from '../render/pasture'
import { drawFarm } from '../render/timber'
import { drawBridge, frontRail } from '../render/bridges'
import { Mini } from './icons'

type Painted = 'garden' | 'wheat' | 'sheep' | 'bridge' | 'stone'
const motifs: Record<Exclude<Reward, Painted>, Sprite> = {
  camp: 'camp',
  cottage: 'cottage',
  tower: 'tower',
  mill: 'mill',
  market: 'market',
  orchard: 'apple',
  smithy: 'smithy',
  observatory: 'observatory',
  forge: 'forge',
  district: 'hall',
  fountain: 'fountain',
  harbor: 'harbor',
  castle: 'keep',
  dragon: 'dragon',
  airship: 'airship',
  library: 'library',
  ancient: 'worldTree',
}

function PaintedIcon({ id }: { id: Painted }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const side = id === 'sheep' ? 18 : 44
  useLayoutEffect(() => {
    const p = ref.current!.getContext('2d')!
    p.clearRect(0, 0, side, side)
    if (id === 'sheep') grazing(p, [[8, 12]], 3)
    else if (id === 'garden' || id === 'wheat')
      drawFarm(p, { at: [22, 25], size: 10, crop: id === 'wheat' ? 'wheat' : 'greens' })
    else {
      const crossing = {
        from: [5, 17],
        to: [38, 33],
        style: 'arch',
        surface: id === 'stone' ? 'stone' : 'timber',
      } as const
      drawBridge(p, crossing)
      frontRail(p, crossing)
    }
  }, [id, side])
  return <canvas aria-hidden="true" ref={ref} width={side} height={side} />
}

export function RewardIcon({ id }: { id: Reward }) {
  return id === 'garden' ||
    id === 'wheat' ||
    id === 'sheep' ||
    id === 'bridge' ||
    id === 'stone' ? (
    <PaintedIcon id={id} />
  ) : (
    <Mini size={40} kind={motifs[id]} />
  )
}
