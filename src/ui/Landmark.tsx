import { useState } from 'react'
import { XIcon } from '@primer/octicons-react'
import type { World } from '../world/model'
import { countLabel, dayAt, span, title } from './landmarks'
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
  const [selected, select] = useState<number | null>(null)
  const [hovered, hover] = useState<number | null>(null)
  const day = hovered ?? selected
  function describe(index: number) {
    const { date, count } = days[index]
    return dayFormat.format(new Date(date)) + ' · ' + countLabel(count)
  }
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
          value={selected ?? 0}
          aria-valuetext={describe(selected ?? 0)}
          onFocus={() => select((d) => d ?? 0)}
          onBlur={() => select(null)}
          onChange={(event) => {
            hover(null)
            select(event.currentTarget.valueAsNumber)
          }}
          onKeyDown={() => hover(null)}
          onPointerMove={(e) => {
            if (e.pointerType !== 'mouse' || e.buttons) return
            const rect = e.currentTarget.getBoundingClientRect()
            hover(dayAt(e.clientX - rect.left, rect.width, days.length))
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse') hover(null)
          }}
        />
      </div>
      <div className="detail">{day === null ? summary : describe(day)}</div>
      <button onClick={close} className="bare close" aria-label="Close landmark details">
        <XIcon size={18} />
      </button>
    </div>
  )
}
