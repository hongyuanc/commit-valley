import { season, lanternThreshold } from '../world/season'
import { useEffect, useRef, useState } from 'react'
import { DownloadIcon, PlusIcon } from '@primer/octicons-react'
import {
  forget,
  fromGitHub,
  keep,
  provenance,
  retrieve,
  stored,
  temporary,
  type WorldSelection,
} from '../data/books'
import { missingYear, remember, serialize } from '../data/history'
import type { World } from '../world/model'
import { save } from '../export/image'
import { span, countLabel } from './landmarks'

interface Props {
  world: World
  selection: WorldSelection
  name: string
  update: (value: WorldSelection) => void
  onForget: () => void
}

export function RecordHistory({ world, selection, name, update, onForget }: Props) {
  const { source, data } = selection
  const { login, history, days } = data
  const saved = source === 'github' || source === 'saved'
  const year = missingYear(data)
  const { weeks, months, years, best } = world.progress.scores
  const { average, lanterns } = season(world.stats)
  const light = { meadow: 'Brass lanterns', sakura: 'Paper lanterns', neon: 'Neon signs' }[
    world.theme
  ]
  const request = useRef<AbortController | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirming, confirm] = useState(false)
  const [result, announce] = useState('')
  useEffect(() => () => request.current?.abort(), [])

  async function earlier() {
    if (!year || !saved || busy) return
    const controller = new AbortController()
    request.current = controller
    setBusy(true)
    setError('')
    announce('')
    try {
      const older = await retrieve(login, controller.signal, year)
      if (controller.signal.aborted) return
      const latest = fromGitHub(data, stored(login))
      const record = remember(remember(latest.history, history), older.days)
      const next = { ...latest, history: record }
      keep(next)
      const gained = record.reduce((sum, d) => sum + d.count, 0) - world.progress.scores.total
      update({ ...selection, data: next })
      announce(year + ' complete. Added ' + countLabel(gained) + '.')
    } catch (e) {
      if (!controller.signal.aborted)
        setError(e instanceof Error ? e.message : 'Could not add that year. Please try again.')
    } finally {
      if (!controller.signal.aborted) setBusy(false)
    }
  }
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
      <section>
        <h3>All recorded days</h3>
        <strong>{span({ days: history })}</strong>
        <p>
          {countLabel(world.progress.scores.total)} · {countLabel(history.length, 'day')} on record
        </p>
        <p>
          {countLabel(weeks, 'active week')} · {countLabel(months, 'active month')} ·{' '}
          {countLabel(years, 'active year')} · {best}-day best streak
        </p>
        <p>
          Territory and achievements use the highest count saved for each date. Gaps break streaks.
        </p>
      </section>
      {saved && year && (
        <div className="record-actions">
          <button className="action green" disabled={busy} onClick={earlier}>
            {busy ? <span className="loader" /> : <PlusIcon size={16} />}
            {busy ? 'Adding ' + year + '…' : 'Add ' + year + ' from GitHub'}
          </button>
          <p>Fill in the previous year. Overlapping dates count once.</p>
          <strong role="status">{result}</strong>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <section>
        <h3>Latest 365 days</h3>
        <strong>{span({ days })}</strong>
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
          Includes the username, dates, counts, theme and personal touches. Open the JSON file in
          the world picker to play it back offline.
        </p>
      </div>
      {saved &&
        (confirming ? (
          <div className="confirm">
            <p>
              Remove @{login} from this browser and return to the example? Generating again will
              start a new record.
            </p>
            <button className="bare" onClick={() => confirm(false)}>
              Cancel
            </button>
            <button className="bare caution" onClick={clear}>
              Forget this world
            </button>
          </div>
        ) : (
          <button className="bare caution" disabled={busy} onClick={() => confirm(true)}>
            Forget saved history
          </button>
        ))}
    </>
  )
}
