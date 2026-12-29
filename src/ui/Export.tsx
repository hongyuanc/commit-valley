import { useEffect, useRef, useState } from 'react'
import { CheckIcon, CopyIcon, DownloadIcon, SyncIcon } from '@primer/octicons-react'
import { invitation, profile } from '../export/profile'
import type { WorldSelection } from '../data/books'
import { Crest } from './Crest'
import { Modal } from './Modal'
import { LiveReadme } from './LiveReadme'
import { Playback } from './Playback'
import type { Scene } from '../render/scene'
import { save } from '../export/image'
import { film, styles, type Film, type Style } from '../export/film'
import { choices, details, embed, render, type Format } from '../export/format'
import type { Personal } from '../world/personal'
import { Personalize } from './Personalize'

interface Props {
  scene: Scene
  owner: string
  source: WorldSelection['source']
  replay: boolean
  personal?: Personal
  customize: (value: Personal) => void
  close: () => void
}

const preferred = (): Format =>
  matchMedia('(prefers-reduced-motion: reduce)').matches ? 'png' : 'gif'
export function Export({ scene, owner, source, replay, close, personal, customize }: Props) {
  const canShareLive = source === 'github' || source === 'saved'
  // The Chronicle's "Watch it grow" opens the local, seekable replay.
  const [live, setLive] = useState(canShareLive && !replay)
  const [style, setStyle] = useState<Style>('evolution')
  const [format, setFormat] = useState<Format>('gif')
  const { motto, title: honor } = scene.world.personal ?? {}
  const title = style === 'world' ? '' : motto || honor || ''
  const [editing, setEditing] = useState(false)
  const [movie, setMovie] = useState<Film | 'failed' | null>(null)
  const [attempt, retry] = useState(0)
  const cutout = style === 'world' && format !== 'gif'
  const [pair, setPair] = useState(() => preferred() === 'png')
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const [progress, setProgress] = useState<number | null>(null)
  const active = useRef<AbortController | null>(null)
  const snippet = useRef<HTMLDetailsElement>(null)
  const [captioned, setCaptioned] = useState(true)
  const story = captioned ? profile(scene.world, source, __VALLEY_ORIGIN__, title) : undefined
  const { filename, markdown, still } = embed(
    format,
    style,
    pair,
    scene.world.theme,
    story,
    scene.world.year,
  )
  const { label, info, size } = details(style, format)
  const working = progress !== null
  const options = choices[style]
  useEffect(() => {
    if (live) return
    let mounted = true
    film(scene, style, owner, { transparent: cutout, title }).then(
      (prepared) => {
        if (mounted) setMovie(prepared)
      },
      () => {
        if (mounted) setMovie('failed')
      },
    )
    return () => {
      mounted = false
      active.current?.abort()
    }
  }, [scene, style, owner, cutout, attempt, title, live])

  function choose(option: Format) {
    if (style === 'world' && cutout !== (option !== 'gif')) setMovie(null)
    setFormat(option)
    setCopied(false)
    setError('')
  }
  function select(value: Style) {
    if (value === style) return
    setMovie(null)
    setStyle(value)
    choose(
      value === 'evolution'
        ? 'gif'
        : style !== 'evolution' && choices[value].includes(format)
          ? format
          : preferred(),
    )
  }
  async function download() {
    if (!movie || movie === 'failed') return
    const controller = new AbortController()
    active.current = controller
    const { signal } = controller
    setProgress(0)
    setError('')
    try {
      const blob = await render(
        scene,
        format,
        { signal, progress: setProgress },
        movie,
        pair,
        story,
      )
      if (!signal.aborted) save(blob, filename)
    } catch {
      if (!signal.aborted) setError('Could not prepare this image. Try another format.')
    } finally {
      if (!signal.aborted) setProgress(null)
    }
  }
  async function copy() {
    setError('')
    try {
      await navigator.clipboard.writeText(markdown)
      setCopied(true)
    } catch {
      if (snippet.current) snippet.current.open = true
      setError('Select the Markdown to copy it manually.')
    }
  }
  const downloadOptions = (
    <>
      {movie === 'failed' ? (
        <div className="preview-error">
          <p role="alert">
            The preview couldn’t load. Try again or choose a transparent image in Pure World.
          </p>
          <button
            className="action"
            onClick={() => {
              setMovie(null)
              retry((n) => n + 1)
            }}
          >
            Retry preview
          </button>
        </div>
      ) : movie ? (
        <Playback
          key={style + format + (editing ? '-edit' : '')}
          paused={editing}
          scene={scene}
          movie={movie}
          working={working}
          format={format}
        />
      ) : (
        <p role="status" className="preparing">
          Preparing preview…
        </p>
      )}
      {options.length > 1 ? (
        <div className="formats" role="group" aria-label="Image format">
          {options.map((option) => (
            <button
              key={option}
              type="button"
              disabled={working}
              aria-pressed={option === format}
              onClick={() => choose(option)}
            >
              {details(style, option).label}
              <small>{details(style, option).size}</small>
            </button>
          ))}
        </div>
      ) : null}
      <p aria-live="polite">
        {options.length === 1 && (
          <strong>
            {label} · {size} ·{' '}
          </strong>
        )}
        {info}
      </p>
      <Personalize
        world={scene.world}
        value={personal ?? {}}
        onOpen={setEditing}
        change={(value) => {
          setCopied(false)
          setError('')
          customize(value)
        }}
        working={working}
        framed={style !== 'world'}
      />
      {format !== 'png' && (
        <label className="include-still">
          <input
            type="checkbox"
            checked={pair}
            onChange={(event) => {
              setPair(event.target.checked)
              setCopied(false)
              setError('')
            }}
            disabled={working}
          />
          Include a still for reduced motion (ZIP)
        </label>
      )}
      <div className="embed">
        <label className="story-toggle">
          <input
            type="checkbox"
            disabled={working}
            checked={captioned}
            onChange={(e) => {
              setCaptioned(e.target.checked)
              setCopied(false)
              setError('')
            }}
          />
          Include a personal caption and link
        </label>
        {story && (
          <div className="story-preview">
            <Crest value={scene.world.identity} />
            <div>
              <p>{story.caption}</p>
              <a href={story.href} target="_blank" rel="noreferrer">
                {invitation}
              </a>
              {!__VALLEY_ORIGIN__ && <small>Local setup · Requires repository access</small>}
            </div>
          </div>
        )}
        <div className="export-actions">
          <button
            className="action green"
            onClick={download}
            disabled={working || !movie || movie === 'failed'}
            aria-live="polite"
          >
            <DownloadIcon size={18} />
            {working ? 'Rendering ' + progress + '%' : 'Download ' + (still ? 'ZIP' : label)}
          </button>
          <button className="action" onClick={copy} aria-live="polite">
            {copied ? <CheckIcon /> : <CopyIcon />}
            {copied ? 'Copied' : 'Copy Markdown'}
          </button>
        </div>
        <p>
          {still ? (
            'Unzip both images beside your README and paste the Markdown.'
          ) : (
            <>
              Save <code>{filename}</code> beside your README and paste the Markdown.
            </>
          )}
        </p>
        <details ref={snippet}>
          <summary>View Markdown</summary>
          <code className="snippet">{markdown}</code>
        </details>
      </div>
      {error && <p role="alert">{error}</p>}
    </>
  )
  return (
    <Modal title="Export your valley" variant="export-dialog" close={close}>
      {canShareLive && (
        <div className="export-target" role="group" aria-label="Export destination">
          <button
            className="bare"
            aria-pressed={live}
            disabled={working}
            onClick={() => {
              setEditing(false)
              setLive(true)
            }}
          >
            <SyncIcon /> Live README
          </button>
          <button
            className="bare"
            aria-pressed={!live}
            disabled={working}
            onClick={() => setLive(false)}
          >
            <DownloadIcon /> Download files
          </button>
        </div>
      )}
      <div className="sections" role="group" aria-label="Export style">
        {(Object.keys(styles) as Style[]).map((key) => (
          <button
            key={key}
            className="bare"
            aria-pressed={key === style}
            disabled={working}
            onClick={() => select(key)}
          >
            {styles[key]}
          </button>
        ))}
      </div>
      {live ? (
        <LiveReadme
          biome={scene.world.personal?.biome}
          year={scene.world.year}
          login={scene.world.login}
          theme={scene.world.theme}
          style={style}
        />
      ) : (
        downloadOptions
      )}
    </Modal>
  )
}
