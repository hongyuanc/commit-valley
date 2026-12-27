import { useEffect, useRef, useState } from 'react'
import { CheckIcon, CopyIcon, DownloadIcon } from '@primer/octicons-react'
import { Modal } from './Modal'
import type { Scene } from '../render/scene'
import { save } from '../export/image'
import { embed, formats, render, type Format } from '../export/format'

export function Export({ scene, close }: { scene: Scene; close: () => void }) {
  const [format, setFormat] = useState<Format>(() =>
    matchMedia('(prefers-reduced-motion: reduce)').matches ? 'png' : 'gif',
  )
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const [progress, setProgress] = useState<number | null>(null)
  const active = useRef<AbortController | null>(null)
  const { filename, markdown } = embed(format)
  const { label, info } = formats[format]
  const working = progress !== null
  useEffect(() => () => active.current?.abort(), [scene])

  function choose(option: Format) {
    setFormat(option)
    setCopied(false)
    setError('')
  }
  async function download() {
    const controller = new AbortController()
    active.current = controller
    const { signal } = controller
    setProgress(0)
    setError('')
    try {
      const blob = await render(scene, format, { signal, progress: setProgress })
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
      setError('Select the Markdown above to copy it manually.')
    }
  }
  return (
    <Modal title="Export your valley" close={close}>
      <div className="formats" role="group" aria-label="Image format">
        {(Object.keys(formats) as Format[]).map((option) => (
          <button
            key={option}
            type="button"
            disabled={working}
            aria-pressed={option === format}
            onClick={() => choose(option)}
          >
            {formats[option].label}
            <small>{formats[option].size}</small>
          </button>
        ))}
      </div>
      <p aria-live="polite">{info}</p>
      <button className="action green" onClick={download} disabled={working} aria-live="polite">
        <DownloadIcon size={19} />
        {working ? 'Rendering ' + progress + '%' : 'Download ' + label}
      </button>
      <div className="embed">
        <h3>Embed in a README</h3>
        <p>
          Save <code>{filename}</code> beside your README. Add this Markdown and commit both files.
        </p>
        <code className="snippet">{markdown}</code>
      </div>
      <button className="action" onClick={copy} aria-live="polite">
        {copied ? <CheckIcon /> : <CopyIcon />}
        {copied ? 'Copied' : 'Copy Markdown'}
      </button>
      {error && <p role="alert">{error}</p>}
    </Modal>
  )
}
