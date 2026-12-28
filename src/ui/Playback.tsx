import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { PauseIcon, PlayIcon } from '@primer/octicons-react'
import type { Film } from '../export/film'
import type { Format } from '../export/format'
import type { Scene } from '../render/scene'
import { FPS, LOOP } from '../render/ambient'
import { fullDate, countLabel, spotlight } from './landmarks'

interface Props {
  scene: Scene
  movie: Film
  format: Format
  working: boolean
  paused?: boolean
}

const lastFrame = FPS * LOOP - 1
export function Playback({ scene, movie, format, working, paused }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const animated = format !== 'png'
  const cutout = movie.style === 'world' && format !== 'gif'
  const [playing, play] = useState(
    () => !paused && animated && !matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [frame, seek] = useState(0)
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const change = () => {
      if (media.matches) play(false)
    }
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [])
  useEffect(() => {
    if (!playing || working) return
    const id = setInterval(() => seek((f) => (f === lastFrame ? 0 : f + 1)), 1000 / FPS)
    return () => clearInterval(id)
  }, [playing, working])
  useLayoutEffect(() => {
    const pen = ref.current!.getContext('2d')!
    movie.draw(pen, frame)
  }, [movie, frame])
  const moment = movie.moments[movie.track.at(frame)]
  const time = (frame / FPS).toFixed(1) + ' s'
  return (
    <div className={'playback ' + movie.style}>
      <canvas
        ref={ref}
        width={movie.width}
        height={movie.height}
        role="img"
        aria-label={'Preview of ' + scene.world.identity.name}
        className={cutout ? 'cutout' : ''}
      />
      {animated && (
        <div className="scrub">
          <button
            className="bare"
            disabled={working}
            onClick={() => play(!playing)}
            aria-label={playing ? 'Pause preview' : 'Play preview'}
          >
            {playing ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
          </button>
          <input
            type="range"
            min={0}
            max={lastFrame}
            value={frame}
            step={1}
            disabled={working}
            aria-label="Preview position"
            aria-valuetext={
              moment
                ? [
                    fullDate(moment.date),
                    spotlight(moment, scene.world.theme),
                    countLabel(moment.growth, 'growth point'),
                    countLabel(moment.total),
                    time,
                  ]
                    .filter(Boolean)
                    .join(' · ')
                : time
            }
            onChange={(e) => {
              play(false)
              seek(Number(e.target.value))
            }}
          />
          <span>{moment ? fullDate(moment.date) : time}</span>
        </div>
      )}
    </div>
  )
}
