import { useRef, useState } from 'react'
import { CheckIcon, CopyIcon } from '@primer/octicons-react'
import type { Biome } from '../world/biomes'
import type { Theme } from '../world/themes'
import { liveHeights, type Style } from '../export/film'
import { liveEmbed, publicHost } from '../export/live'

const origin = __VALLEY_ORIGIN__ || 'https://' + publicHost
const smooth = { format: 'gif', fps: 12 } as const
const compact = { format: 'gif', fps: 6 } as const
const png = { format: 'png', fps: undefined } as const
const formats = [smooth, compact, png]

function LiveImage({ path, alt, style }: { path: string; alt: string; style: Style }) {
  const [state, setState] = useState<'loading' | 'loaded' | 'failed'>('loading')
  return (
    <div
      className="live-preview"
      style={{
        aspectRatio: '640 / ' + liveHeights[style],
        maxWidth: (32 * 640) / liveHeights[style] + 'dvh',
      }}
    >
      {state === 'failed' ? (
        <div className="preview-error">
          <p role="alert">Couldn’t load the public valley.</p>
          <button className="action" onClick={() => setState('loading')}>
            Retry preview
          </button>
        </div>
      ) : (
        <>
          {state === 'loading' && <p role="status">Drawing the public valley…</p>}
          <img
            src={path}
            alt={alt}
            hidden={state !== 'loaded'}
            onLoad={() => setState('loaded')}
            onError={() => setState('failed')}
          />
        </>
      )}
    </div>
  )
}

export function LiveReadme({
  biome,
  year,
  login,
  theme,
  style,
}: {
  biome?: Biome
  year?: number
  login: string
  theme: Theme
  style: Style
}) {
  const [choice, setChoice] = useState<(typeof formats)[number]>(() =>
    matchMedia('(prefers-reduced-motion: reduce)').matches ? png : smooth,
  )
  const [pinned, pin] = useState(false)
  const [still, setStill] = useState(false)
  const [copied, setCopied] = useState('')
  const [failed, setFailed] = useState('')
  const snippet = useRef<HTMLDetailsElement>(null)
  const { path, alt, markdown } = liveEmbed(
    origin,
    login,
    theme,
    style,
    choice.format,
    still,
    choice.fps,
    biome,
    pinned ? year : undefined,
  )
  async function copy() {
    setFailed('')
    try {
      await navigator.clipboard.writeText(markdown)
      setCopied(markdown)
    } catch {
      if (snippet.current) snippet.current.open = true
      setFailed(markdown)
    }
  }
  return (
    <>
      {year && (
        <div className="chart-views" role="group" aria-label="README calendar">
          <button className="bare" aria-pressed={!pinned} onClick={() => pin(false)}>
            Last 365 days
          </button>
          <button className="bare" aria-pressed={pinned} onClick={() => pin(true)}>
            {year} island
          </button>
        </div>
      )}
      <LiveImage key={path} path={path} alt={alt} style={style} />
      <div className="formats live-formats" role="group" aria-label="Live image format">
        {formats.map((option) => (
          <button
            key={option.fps ?? option.format}
            aria-pressed={choice === option}
            onClick={() => setChoice(option)}
          >
            {option.format === 'gif' ? `GIF · ${option.fps} FPS` : 'Still PNG'}
          </button>
        ))}
      </div>
      {choice.format === 'gif' && (
        <label className="include-still">
          <input type="checkbox" checked={still} onChange={(e) => setStill(e.target.checked)} />
          Include a still for reduced motion
        </label>
      )}
      <div className="embed live-embed">
        <button className="action green" onClick={copy} aria-live="polite">
          {copied === markdown ? <CheckIcon /> : <CopyIcon />}
          {copied === markdown ? 'Copied' : 'Copy live Markdown'}
        </button>
        <p>
          Paste once into your README.{' '}
          {pinned ? (
            <>
              This island shows only @{login}’s public GitHub activity in {year}.
            </>
          ) : (
            <>Your valley follows @{login}’s last 365 days of public GitHub activity.</>
          )}
        </p>
        <details ref={snippet}>
          <summary>View Markdown</summary>
          <code className="snippet">{markdown}</code>
        </details>
        {failed === markdown && <p role="alert">Select the Markdown to copy it manually.</p>}
        <small>
          {new URL(origin).host} refreshes the image on the first view after an hour. GitHub may
          cache it longer. Choose Download files for saved history and customizations.
        </small>
      </div>
    </>
  )
}
