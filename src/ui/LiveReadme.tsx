import { useRef, useState } from 'react'
import { CheckIcon, CopyIcon } from '@primer/octicons-react'
import type { Theme } from '../world/themes'
import { heights, type Style } from '../export/film'
import { liveEmbed, type LiveFormat } from '../export/live'

const origin = __VALLEY_ORIGIN__ || 'https://commit-valley.vercel.app'

function LiveImage({ path, alt, style }: { path: string; alt: string; style: Style }) {
  const [state, setState] = useState<'loading' | 'loaded' | 'failed'>('loading')
  return (
    <div
      className="live-preview"
      style={{
        aspectRatio: '640 / ' + heights[style],
        maxWidth: (32 * 640) / heights[style] + 'dvh',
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

export function LiveReadme({ login, theme, style }: { login: string; theme: Theme; style: Style }) {
  const [format, setFormat] = useState<LiveFormat>(() =>
    matchMedia('(prefers-reduced-motion: reduce)').matches ? 'png' : 'gif',
  )
  const [still, setStill] = useState(false)
  const [copied, setCopied] = useState('')
  const [failed, setFailed] = useState('')
  const snippet = useRef<HTMLDetailsElement>(null)
  const { path, alt, markdown } = liveEmbed(origin, login, theme, style, format, still)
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
      <LiveImage key={path} path={path} alt={alt} style={style} />
      <div className="formats" role="group" aria-label="Live image format">
        {(['gif', 'png'] as const).map((choice) => (
          <button key={choice} aria-pressed={choice === format} onClick={() => setFormat(choice)}>
            {choice === 'gif' ? 'Animated GIF' : 'Still PNG'}
          </button>
        ))}
      </div>
      {format === 'gif' && (
        <label className="include-still">
          <input type="checkbox" checked={still} onChange={(e) => setStill(e.target.checked)} />
          Include a still for reduced motion
        </label>
      )}
      <div className="embed live-embed">
        <strong>Paste once into your README</strong>
        <p>
          This image uses @{login}’s last 365 days of public GitHub activity. It refreshes on the
          next view after an hour. GitHub may cache it longer.
        </p>
        <button className="action green" onClick={copy} aria-live="polite">
          {copied === markdown ? <CheckIcon /> : <CopyIcon />}
          {copied === markdown ? 'Copied' : 'Copy live Markdown'}
        </button>
        <details ref={snippet}>
          <summary>View Markdown</summary>
          <code className="snippet">{markdown}</code>
        </details>
        {failed === markdown && <p role="alert">Select the Markdown to copy it manually.</p>}
        <small>
          Hosted by {new URL(origin).host}. Choose Download files to include saved history and
          customizations.
        </small>
      </div>
    </>
  )
}
