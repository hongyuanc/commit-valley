import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckIcon, ChevronRightIcon, PlusIcon } from '@primer/octicons-react'
import { addYear, provenance, temporary, type WorldSelection } from '../data/books'
import { islands, latestYear, missingYears, viewName } from '../data/islands'
import type { RecordBook, View } from '../data/history'
import { generate, regionSeed } from '../world/generate'
import { identity } from '../world/identity'
import { regionFor } from '../world/regions'
import { makeScene } from '../render/scene'
import { Pixel } from './icons'
import { countLabel, span } from './landmarks'
import { Modal } from './Modal'
import { useTheme } from './Theme'

interface Props {
  selection: WorldSelection
  name: string
  visit: (view: View, data?: RecordBook) => void
  close: () => void
  demo: () => void
}

export function Archipelago({ selection: { source, data }, name, visit, close, demo }: Props) {
  const theme = useTheme()
  const chart = useRef<HTMLDivElement>(null)
  const request = useRef<AbortController | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const years = useMemo(() => islands(data), [data])
  const latest = latestYear(data)
  const view = data.view ?? 'all'
  const local = source === 'github' || source === 'saved'
  const missing = local ? missingYears(latest, years) : []
  const [year, setYear] = useState(missing[0])

  // Paint one stop at a time so the chart is navigable immediately, even
  // with a decade of islands. Retain only their transparent stills.
  useEffect(() => {
    const tiles = chart.current!.querySelectorAll('canvas')
    let i = 0
    function paint() {
      const { year, days } = years[i]
      const world = generate(
        { login: data.login, year, days, personal: data.islands?.[year] },
        days,
        theme,
      )
      makeScene(world).draw(tiles[i].getContext('2d')!, 1.5)
      if (++i < tiles.length) frame = requestAnimationFrame(paint)
    }
    let frame = requestAnimationFrame(paint)
    return () => cancelAnimationFrame(frame)
  }, [years, data, theme])
  useEffect(() => () => request.current?.abort(), [])

  async function load(year: number) {
    setYear(year)
    const controller = new AbortController()
    request.current = controller
    setBusy(true)
    setError('')
    try {
      const next = await addYear(data, year, controller.signal)
      if (!controller.signal.aborted) visit(year, next)
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(err instanceof Error ? err.message : 'Could not load this island. Try again.')
        setBusy(false)
      }
    }
  }

  return (
    <Modal title="Archipelago" variant="archipelago" close={close}>
      <div className="chart-owner">
        <strong>{name}</strong> · {provenance[source]} · {countLabel(years.length, 'island')}
        <p>Choose a year to visit its island. Each starts fresh in January.</p>
      </div>
      {missing.length > 0 && (
        <div className="chart-add">
          <select
            aria-label="Year to add"
            value={year}
            disabled={busy}
            onChange={(e) => {
              setYear(Number(e.target.value))
              setError('')
            }}
          >
            {missing.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <button className="action green" disabled={busy} onClick={() => load(year)}>
            {busy ? <span className="loader" /> : <PlusIcon />}
            {busy ? 'Loading ' + year + '…' : 'Add from GitHub'}
          </button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {local && temporary(data.login) && (
        <p>This tab keeps your islands. Save a copy in Chronicle → History before leaving.</p>
      )}
      <div className="chart-views" role="group" aria-label="Other calendars">
        {(['rolling', 'all'] as const).map((v) => (
          <button
            key={v}
            className="bare"
            aria-pressed={v === view}
            disabled={busy}
            onClick={() => visit(v)}
          >
            {view === v && <CheckIcon size={16} />}
            {viewName(v)}
          </button>
        ))}
      </div>
      <div className="sea-chart" ref={chart} role="group" aria-label="Yearly islands">
        {years.map(({ year, days, partial }, index) => {
          const total = days.reduce((sum, d) => sum + d.count, 0)
          const region = regionSeed(data.login, year)
          const village = data.islands?.[year]?.name || identity(region, regionFor(region)).name
          const range = span({ days })
          const fetchFull = partial && source === 'github' && year < latest
          return (
            <div className="port" key={year}>
              {index + 1 < years.length && (
                <div className="passage" aria-hidden="true">
                  <svg viewBox="0 0 100 40" preserveAspectRatio="none">
                    <path
                      d="M0 12 Q38 -9 46 17 T100 29"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeDasharray="2 6"
                      strokeLinecap="round"
                    />
                  </svg>
                  <Pixel name="ship" size={32} />
                </div>
              )}
              <button
                className="bare island"
                aria-pressed={view === year}
                disabled={busy}
                onClick={() => (fetchFull ? load(year) : visit(year))}
                title={range}
              >
                <canvas width="560" height="302" aria-hidden="true" />
                <span className="port-label">
                  <strong>
                    {view === year && <CheckIcon size={16} />}
                    {year}
                  </strong>
                  {!fetchFull && <b>{village}</b>}
                  <span>{fetchFull ? 'Load full year' : countLabel(total)}</span>
                  {partial ? (
                    <small>Partial · {countLabel(days.length, 'day')}</small>
                  ) : (
                    !days.at(-1)!.date.endsWith('-12-31') && <small>{range}</small>
                  )}
                </span>
              </button>
            </div>
          )
        })}
      </div>
      {source === 'example' && years.length === 1 && (
        <button className="bare chart-demo" onClick={demo}>
          Explore Old timer’s 10 islands <ChevronRightIcon />
        </button>
      )}
      <p className="chart-key">
        All years combines your recorded activity. Live README uses the last 365 days by default.
      </p>
    </Modal>
  )
}
