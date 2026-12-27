import { useEffect, useState } from 'react'
import { preferredTheme } from '../data/appearance'
import App from '../App'
import { prepareSkies } from '../render/skies'
import { loadArtwork } from '../render/artwork'
import { Pixel } from './icons'

export function Startup() {
  const [theme] = useState(() => preferredTheme(new URLSearchParams(location.search).get('theme')))
  const [state, setState] = useState<'loading' | 'failed' | 'ready'>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    void prepareSkies()
    loadArtwork().then(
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

  if (state === 'ready') return <App initialTheme={theme} />
  return (
    <main className="app welcome" data-theme={theme}>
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
