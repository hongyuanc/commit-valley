import { useEffect, useState } from 'react'
import App from '../App'
import { loadArtwork } from '../render/artwork'
import { Pixel } from './icons'

export function Startup() {
  const [state, setState] = useState<'loading' | 'failed' | 'ready'>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    loadArtwork(attempt).then(
      () => active && setState('ready'),
      () => active && setState('failed'),
    )
    return () => {
      active = false
    }
  }, [attempt])

  function retry() {
    setState('loading')
    setAttempt((n) => n + 1)
  }

  if (state === 'ready') return <App />
  return (
    <main className="app welcome">
      <div className="brand">
        <h1>Commit Valley</h1>
      </div>
      <div className="paper">
        <Pixel name="sprout" size={38} />
        {state === 'failed' ? (
          <>
            <p role="alert">
              The village artwork couldn’t load. Check your connection and try again.
            </p>
            <button type="button" className="action green" onClick={retry}>
              Retry
            </button>
          </>
        ) : (
          <p role="status">Growing your valley…</p>
        )}
      </div>
    </main>
  )
}
