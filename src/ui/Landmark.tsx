import { rewardName } from './naming'
import { findReward } from '../world/progression'
import { type CSSProperties, useState } from 'react'
import { XIcon, ChevronLeftIcon, ChevronRightIcon } from '@primer/octicons-react'
import type { World } from '../world/model'
import { countLabel, dayAt, fullDate, landmark, requirement, span } from './landmarks'
import { Mini } from './icons'
import type { Visit } from './visits'
import { RewardIcon } from './RewardIcon'

export function Landmark({
  site,
  world,
  x,
  y,
  close,
}: {
  site: Visit
  world: World
  x: number
  y: number
  close: () => void
}) {
  const { kind, reward } = site
  const { name, icon } = kind
    ? landmark(world, site)
    : { name: rewardName(site.reward, world.theme), icon: null }
  const earned = reward && world.progress.earned[reward]
  const castleNeeds = findReward('castle').needs.flatMap(([key, target]) => {
    const left = target - world.progress.scores[key]
    return left > 0 ? [countLabel(left, key === 'growth' ? 'growth point' : 'active day')] : []
  })
  const award = earned ? world.periods.find((p) => p.days.some((d) => d.date === earned)) : null
  const [period, show] = useState(site.chapter.index)
  const chapter = world.periods[period]
  const { days } = chapter
  const [selected, select] = useState<number | null>(null)
  const [hovered, hover] = useState<number | null>(null)
  function shift(delta: number) {
    select(null)
    hover(null)
    show((index) => (index + delta + world.periods.length) % world.periods.length)
  }
  const day = hovered ?? selected
  function describe(index: number) {
    const { date, count } = days[index]
    return fullDate(date) + ' · ' + countLabel(count)
  }
  const summary = countLabel(chapter.total) + ' · ' + countLabel(chapter.active, 'active day')
  return (
    <div
      id="landmark"
      tabIndex={-1}
      role="group"
      aria-label={name + ' · ' + summary}
      className="note paper"
      style={{ '--chapter-x': x + 'px', top: y } as CSSProperties}
    >
      <div className="note-title">
        {kind ? (
          <Mini kind={icon ?? kind} size={32} />
        ) : (
          <div className="pin-icon">
            <RewardIcon id={reward} />
          </div>
        )}
        <div>
          <strong>{name}</strong>
          <small>
            {earned && award ? (
              <button
                className="bare award-day"
                title="Jump to the day this was earned"
                onClick={() => {
                  show(award.index)
                  hover(null)
                  select(award.days.findIndex((d) => d.date === earned))
                }}
              >
                Earned {fullDate(earned)}
              </button>
            ) : earned ? (
              'Earned ' + fullDate(earned)
            ) : kind === 'scaffold' ? (
              rewardName('castle', world.theme)
            ) : (
              'Year in review'
            )}
          </small>
        </div>
      </div>
      {reward && (
        <div className="reason">{findReward(reward).needs.map(requirement).join(' · ')}</div>
      )}
      {kind === 'scaffold' && <div className="reason">{castleNeeds.join(' · ')} left</div>}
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
      <div className="period">
        <button
          className="bare"
          type="button"
          onClick={() => shift(-1)}
          aria-label="Previous period"
        >
          <ChevronLeftIcon />
        </button>
        <span aria-live="polite">{span(chapter)}</span>
        <button className="bare" type="button" onClick={() => shift(1)} aria-label="Next period">
          <ChevronRightIcon />
        </button>
      </div>
      <button onClick={close} className="bare close" aria-label="Close landmark details">
        <XIcon size={18} />
      </button>
    </div>
  )
}
