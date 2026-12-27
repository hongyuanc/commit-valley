import { Fragment, useLayoutEffect, useRef, useState, type ChangeEvent } from 'react'
import { CheckIcon, UploadIcon } from '@primer/octicons-react'
import { examples, type Example } from '../data/examples'
import { sample, savedHandles, stored, type WorldSelection } from '../data/books'
import { restore } from '../data/history'
import { generate } from '../world/generate'
import { makeScene } from '../render/scene'
import { surface } from '../render/pixels'
import { Modal } from './Modal'
import { countLabel } from './landmarks'

// Generate a thumbnail once per example. Keep only the small canvas, so
// opening the picker doesn't retain every full scene.
const previews = new Map<Example, { image: HTMLCanvasElement; stage: string; total: number }>()
function preview(id: Example) {
  const ready = previews.get(id)
  if (ready) return ready
  const { data } = sample(id)
  const world = generate(data, data.history)
  const tile = surface()
  makeScene(world).draw(tile, 1.5)
  const p = surface(280, 151)
  p.imageSmoothingEnabled = true
  p.drawImage(tile.canvas, 0, 0, 280, 151)
  const item = {
    image: p.canvas,
    stage: world.progress.stage.name,
    total: world.progress.scores.total,
  }
  previews.set(id, item)
  return item
}

function Thumbnail({ id }: { id: Example }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [caption, setCaption] = useState('')
  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() => {
      const { image, stage, total } = preview(id)
      ref.current!.getContext('2d')!.drawImage(image, 0, 0)
      setCaption(stage + ' · ' + total.toLocaleString('en-US'))
    })
    return () => cancelAnimationFrame(frame)
  }, [id])
  return (
    <>
      <canvas aria-hidden="true" ref={ref} width={280} height={151}></canvas>
      <small>{caption}</small>
    </>
  )
}

export function Examples({
  current,
  pick,
  close,
}: {
  current: WorldSelection
  pick: (value: WorldSelection) => void
  close: () => void
}) {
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
      const data = restore(text.trim())
      if (input.current) pick({ source: 'file', data, example: null })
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
                <small>{countLabel(data.history.reduce((n, d) => n + d.count, 0))}</small>
              </button>
            ))}
          </div>
        </section>
      )}
      <section>
        <h3>Example worlds</h3>
        <p>Fictional contribution histories, available offline.</p>
        <div className="examples">
          {examples.map((e) => (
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
                <Thumbnail id={e.id} />
                <span className="sr-only">{e.description}</span>
                {current.example === e.id && <CheckIcon size={18} />}
              </button>
            </Fragment>
          ))}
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
