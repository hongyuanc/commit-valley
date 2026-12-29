import { biomes, landscape, type Biome } from '../world/biomes'
import type { World } from '../world/model'
import type { Theme } from '../world/themes'
import { progression } from '../world/progression'
import { useTheme } from './Theme'
import { Fragment, useLayoutEffect, useRef, useState, type ChangeEvent } from 'react'
import { CheckIcon, UploadIcon } from '@primer/octicons-react'
import { examples, type Example } from '../data/examples'
import { sample, savedHandles, stored, type WorldSelection } from '../data/books'
import { viewCalendar, viewName } from '../data/islands'
import { readSnapshot } from '../data/history'
import { generate } from '../world/generate'
import { makeScene } from '../render/scene'
import { surface } from '../render/pixels'
import { Modal } from './Modal'
import { countLabel } from './landmarks'

// Keep the calendar and caption common to all three skins. The picker
// retains the small rasters, never the full generated worlds.
function summary(id: Example) {
  const { data } = sample(id)
  const { stage, scores } = progression(data.history)
  return {
    data,
    stage: stage.name,
    growth: scores.growth,
    total: scores.total,
    pictures: new Map<Theme, HTMLCanvasElement>(),
  }
}
const menu = new Map<Example, ReturnType<typeof summary>>()
function example(id: Example) {
  const cached = menu.get(id)
  if (cached) return cached
  const fresh = summary(id)
  menu.set(id, fresh)
  return fresh
}

// Painting a dozen worlds in the first frame can stall the dialog for
// half a second. Let the user select a world as soon as the labels appear.
function usePreviews() {
  const theme = useTheme()
  const slots = useRef(new Map<Example, HTMLCanvasElement>())
  useLayoutEffect(() => {
    const pending: (() => void)[] = []
    for (const [id, canvas] of slots.current) {
      const { data, pictures } = example(id)
      const saved = pictures.get(theme)
      const pen = canvas.getContext('2d')!
      pen.imageSmoothingEnabled = false
      if (saved) {
        pen.drawImage(saved, 0, 0)
        continue
      }
      pending.push(() => {
        const tile = surface()
        makeScene(generate(data, data.history, theme)).draw(tile, 1.5)
        const stamp = surface(canvas.width, canvas.height)
        stamp.drawImage(tile.canvas, 0, 0, canvas.width, canvas.height)
        pictures.set(theme, stamp.canvas)
        pen.drawImage(stamp.canvas, 0, 0)
      })
    }
    let frame = 0
    function paint() {
      pending.shift()?.()
      if (pending.length) frame = requestAnimationFrame(paint)
    }
    if (pending.length) frame = requestAnimationFrame(paint)
    return () => cancelAnimationFrame(frame)
  }, [theme])
  return slots
}

function Landscapes({ world, choose }: { world: World; choose: (biome: Biome) => void }) {
  const grid = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const tiles = grid.current!.querySelectorAll('canvas')
    let i = 0
    function paint() {
      const tile = surface()
      makeScene({ ...world, biome: biomes[i] }).draw(tile, 1.5)
      const p = tiles[i].getContext('2d')!
      p.drawImage(tile.canvas, 0, 0)
      if (++i < biomes.length) frame = requestAnimationFrame(paint)
    }
    let frame = requestAnimationFrame(paint)
    return () => cancelAnimationFrame(frame)
  }, [world])
  return (
    <section>
      <h3>Landscape</h3>
      <p>Keep your calendar, streets and rewards. Choose a new home for your villagers.</p>
      <div className="landscapes" ref={grid}>
        {biomes.map((id) => (
          <button key={id} aria-pressed={id === world.biome} onClick={() => choose(id)}>
            <canvas width={560} height={302} aria-hidden="true" />
            <strong>{landscape[id]}</strong>
            {id === world.biome && <CheckIcon size={16} />}
          </button>
        ))}
      </div>
    </section>
  )
}

export function Examples({
  world,
  setBiome,
  current,
  pick,
  close,
}: {
  world: World
  setBiome: (biome: Biome) => void
  current: WorldSelection
  pick: (value: WorldSelection, theme?: Theme) => void
  close: () => void
}) {
  const slots = usePreviews()
  const [error, setError] = useState('')
  const [fallback, showPaste] = useState(false)
  const pasted = useRef<HTMLTextAreaElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [profiles] = useState(() =>
    savedHandles().flatMap((login) => {
      const data = stored(login)
      return data ? [data] : []
    }),
  )
  function read(text: string) {
    try {
      const { data, theme } = readSnapshot(text.trim())
      if (input.current) pick({ source: 'file', data, example: null }, theme)
    } catch {
      setError('Choose a valid Commit Valley JSON file saved from the Chronicle.')
    }
  }
  async function open(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.size > 1_000_000) {
      setError('Choose a JSON file smaller than 1 MB.')
      return
    }
    try {
      read(await file.text())
    } catch {
      showPaste(true)
      setError('The browser couldn’t read the file. You can paste its contents below.')
    }
  }
  return (
    <Modal title="Choose a world" close={close} variant="picker">
      <Landscapes world={world} choose={setBiome} />
      {profiles.length > 0 && (
        <section>
          <h3>Saved in this browser</h3>
          <div className="saved">
            {profiles.map((data) => (
              <button
                key={data.login}
                onClick={() => pick({ source: 'saved', data, example: null })}
                className="bare"
                aria-pressed={
                  data.login === current.data.login &&
                  (current.source === 'saved' || current.source === 'github')
                }
              >
                <strong>@{data.login}</strong>
                <small>
                  {viewName(data.view ?? 'all')} ·{' '}
                  {countLabel(viewCalendar(data).history.reduce((n, d) => n + d.count, 0))}
                </small>
              </button>
            ))}
          </div>
        </section>
      )}
      <section>
        <h3>Example worlds</h3>
        <p>Offline examples use fictional calendars. Active days, weeks and months earn points.</p>
        <div className="examples">
          {examples.map((e) => {
            const { stage, growth, total } = example(e.id)
            return (
              <Fragment key={e.id}>
                {e.id === 'single' && (
                  <div className="matched">
                    <h3>Time in the valley</h3>
                    <p>Compare 20,000 on one day with one contribution every Friday.</p>
                  </div>
                )}
                {e.id === 'grove' && (
                  <div className="matched">
                    <h3>Two valleys, 1,500 contributions each</h3>
                    <p>Compare 250 active days with 65 days of sprints.</p>
                  </div>
                )}
                <button aria-pressed={current.example === e.id} onClick={() => pick(sample(e.id))}>
                  <strong>{e.name}</strong>
                  <canvas
                    aria-hidden="true"
                    ref={(node) => {
                      if (node) slots.current.set(e.id, node)
                      else slots.current.delete(e.id)
                    }}
                    width={280}
                    height={151}
                  />
                  <small>
                    {stage}
                    <br />
                    {growth.toLocaleString('en-US')} pts
                  </small>
                  <span className="sr-only">
                    {e.description} · {countLabel(total)}
                  </span>
                  {current.example === e.id && <CheckIcon size={18} />}
                </button>
              </Fragment>
            )
          })}
        </div>
      </section>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={open}
        aria-label="Valley file"
      />
      <button className="bare view-all" onClick={() => input.current?.click()}>
        <UploadIcon size={16} />
        Open a saved file
      </button>
      {error && <p role="alert">{error}</p>}
      {fallback && (
        <>
          <textarea
            ref={pasted}
            autoFocus
            placeholder="Paste your saved JSON"
            maxLength={1_000_000}
            rows={3}
            aria-label="Paste your saved JSON"
            spellCheck={false}
          />
          <button className="action green" onClick={() => read(pasted.current?.value ?? '')}>
            Open pasted world
          </button>
        </>
      )}
    </Modal>
  )
}
