import { season, lanternThreshold } from '../world/season'
import { useState } from 'react'
import { DownloadIcon, ChevronRightIcon } from '@primer/octicons-react'
import { forget, provenance, temporary, type WorldSelection } from '../data/books'
import { serialize } from '../data/history'
import { islands, viewName } from '../data/islands'
import { progression } from '../world/progression'
import { Pixel } from './icons'
import type { World } from '../world/model'
import { save } from '../export/image'
import { span, countLabel } from './landmarks'

interface Props {
  world: World
  selection: WorldSelection
  name: string
  explore: () => void
  onForget: () => void
}

export function RecordHistory({ world, selection, name, explore, onForget }: Props) {
  const { source, data } = selection
  const { login, history, days } = data
  const saved = source === 'github' || source === 'saved'
  const { total, weeks, months, years, best } = progression(history).scores
  const year = world.year
  const island = islands(data).find((i) => i.year === year)
  const { average, lanterns } = season(world.stats)
  const light = { meadow: 'Brass lanterns', sakura: 'Paper lanterns', neon: 'Neon signs' }[
    world.theme
  ]
  const [error, setError] = useState('')
  const [confirming, confirm] = useState(false)
  function download() {
    save(
      new Blob([serialize(data, world.theme)], { type: 'application/json' }),
      login + '-valley' + (world.theme === 'meadow' ? '' : '-' + world.theme) + '.json',
    )
  }
  function clear() {
    if (forget(login)) onForget()
    else setError('This browser blocked the request to remove the record.')
  }
  return (
    <>
      <div className="history-head">
        <small>{provenance[source]}</small>
        <strong>{name}</strong>
        <p>
          {source === 'example'
            ? 'A fictional calendar you can explore offline.'
            : source === 'file'
              ? 'Opened from a local file. This snapshot stays separate from your GitHub worlds.'
              : temporary(login)
                ? 'Storage is unavailable. This record lasts for this tab. Save a copy before leaving.'
                : source === 'saved'
                  ? 'A GitHub calendar saved in this browser. Generate again to check for new activity.'
                  : 'Your GitHub calendar is saved in this browser. Generate again to add new activity.'}
        </p>
      </div>
      <button className="action" onClick={explore}>
        <Pixel name="ship" size={24} /> Archipelago · {viewName(data.view ?? 'all')}{' '}
        <ChevronRightIcon />
      </button>
      <section>
        <h3>All recorded days</h3>
        <strong>{span({ days: history })}</strong>
        <p>
          {countLabel(total)} · {countLabel(history.length, 'day')} on record
        </p>
        <p>
          {countLabel(weeks, 'active week')} · {countLabel(months, 'active month')} ·{' '}
          {countLabel(years, 'active year')} · {best}-day best streak
        </p>
        <p>
          Each island grows from that year’s best saved daily counts. Choose All years for combined
          growth and multi-year rewards. Gaps break streaks.
        </p>
      </section>
      {error && <p role="alert">{error}</p>}
      <section>
        <h3>
          {island
            ? year + ' island' + (island.partial ? ' · Partial year' : '')
            : 'Latest 365 days'}
        </h3>
        <strong>{span({ days: island?.days ?? days })}</strong>
        <p>
          {countLabel(world.stats.total)} · {countLabel(world.stats.active, 'active day')}
        </p>
        <p>
          {world.theme === 'neon' ? 'Hydroponic beds and visitors' : 'Flowers, crops and visitors'}{' '}
          follow this calendar.{' '}
          {world.stats.active > 0 && (
            <>
              You averaged {average.toLocaleString('en-US', { maximumFractionDigits: 2 })} per
              active day.{' '}
            </>
          )}
          {lanterns || world.personal?.light === 'night'
            ? light + ' light your doorways.'
            : 'An average of ' +
              lanternThreshold +
              ' per active day lights the ' +
              light.toLowerCase() +
              '.'}
        </p>
      </section>
      <div className="record-actions">
        <button className="action" onClick={download}>
          <DownloadIcon size={17} />
          Save a copy
        </button>
        <p>
          Includes all islands, the selected view, username, dates, counts, theme and personal
          touches. Open the JSON file in the world picker to play it back offline.
        </p>
      </div>
      {saved &&
        (confirming ? (
          <div className="confirm">
            <p>
              Remove all islands for @{login} from this browser and return to the example?
              Generating again will start a new record.
            </p>
            <button className="bare" onClick={() => confirm(false)}>
              Cancel
            </button>
            <button className="bare caution" onClick={clear}>
              Forget this world
            </button>
          </div>
        ) : (
          <button className="bare caution" onClick={() => confirm(true)}>
            Forget saved history
          </button>
        ))}
    </>
  )
}
