import { useState } from 'react'
import { XIcon } from '@primer/octicons-react'
import type { World } from '../world/model'
import { countLabel, span, title } from './landmarks'
import { Mini } from './icons'

const dayFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})

type Site = World['sites'][number]

export function Landmark({
  site,
  x,
  y,
  close,
}: {
  site: Site
  x: number
  y: number
  close: () => void
}) {
  const { kind, chapter } = site
  const { days } = chapter
  const [day, setDay] = useState<number | null>(null)
  const focused = days[day ?? 0]
  const date = dayFormat.format(new Date(focused.date))
  const description = date + ' · ' + countLabel(focused.count)
  const summary = countLabel(chapter.total) + ' · ' + countLabel(chapter.active, 'active day')
  return (
    <div
      id="landmark"
      tabIndex={-1}
      role="group"
      aria-label={title(kind) + ' · ' + summary}
      className="note paper"
      style={{ left: x, top: y }}
    >
      <div className="note-title">
        <Mini kind={kind} size={32} />
        <div>
          <strong>{title(kind)}</strong>
          <small>{span(chapter)}</small>
        </div>
      </div>
      <div className="day-strip">
        {days.map(({ date, count }, index) => (
          <i
            key={date}
            className={index === day ? 'current' : undefined}
            data-level={count === 0 ? 0 : count < 4 ? 1 : count < 9 ? 2 : count < 22 ? 3 : 4}
          />
        ))}
        <input
          type="range"
          aria-label="Daily contributions"
          min={0}
          max={days.length - 1}
          value={day ?? 0}
          aria-valuetext={description}
          onFocus={() => setDay((d) => d ?? 0)}
          onBlur={() => setDay(null)}
          onChange={(event) => setDay(event.currentTarget.valueAsNumber)}
          onPointerMove={(e) => {
            if (e.pointerType !== 'mouse' || e.buttons) return
            const r = e.currentTarget.getBoundingClientRect()
            const index = Math.floor(((e.clientX - r.left) * days.length) / r.width)
            setDay(Math.min(days.length - 1, Math.max(0, index)))
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse') setDay(null)
          }}
        />
      </div>
      <div className="detail">{day === null ? summary : description}</div>
      <button onClick={close} className="bare close" aria-label="Close landmark details">
        <XIcon size={18} />
      </button>
    </div>
  )
}
