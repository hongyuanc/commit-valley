import { useState } from 'react'
import { CheckIcon, CopyIcon, DownloadIcon } from '@primer/octicons-react'
import { Modal } from './Modal'
import type { Scene } from '../render/scene'
import { png, save } from '../export/image'

export function Export({ scene, close }: { scene: Scene; close: () => void }) {
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const filename = 'commit-valley.png'
  const code = '![My Commit Valley](./' + filename + ')'
  async function download() {
    try {
      save(await png(scene), filename)
    } catch {
      setError('Could not prepare this image. Please try again.')
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
    } catch {
      setError('Select the Markdown above to copy it manually.')
    }
  }
  return (
    <Modal title="Export your valley" close={close}>
      <button className="action green" onClick={download}>
        <DownloadIcon size={20} />
        Download PNG
      </button>
      <h3>Embed in a README</h3>
      <p>
        Save the image as <code>{filename}</code> beside your README. Add this Markdown and commit
        both files.
      </p>
      <code className="snippet">{code}</code>
      <button className="action" onClick={copy}>
        {copied ? <CheckIcon /> : <CopyIcon />}
        {copied ? 'Copied' : 'Copy Markdown'}
      </button>
      {error && <p role="alert">{error}</p>}
    </Modal>
  )
}
