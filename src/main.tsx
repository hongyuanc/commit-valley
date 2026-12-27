import { createRoot } from 'react-dom/client'
import '@fontsource/jersey-10/latin.css'
import App from './App'
import { atlas } from './render/scene'
import { Pixel } from './ui/icons'
import './style.css'
import './layout.css'

const root = createRoot(document.getElementById('root')!)
const source = new URL(atlas.src)
let attempt = 0

function Welcome({ failed = false }: { failed?: boolean }) {
  return (
    <main className="app welcome">
      <div className="brand">
        <h1>Commit Valley</h1>
      </div>
      <div className="paper">
        <Pixel name="sprout" size={38} />
        {failed ? (
          <>
            <p role="alert">
              The village artwork couldn’t load. Check your connection and try again.
            </p>
            <button type="button" className="action green" onClick={start}>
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

async function start() {
  root.render(<Welcome />)
  if (attempt > 0) {
    source.searchParams.set('retry', String(attempt))
    atlas.src = source.href
  }
  attempt++
  try {
    await atlas.decode()
  } catch {
    root.render(<Welcome failed />)
    return
  }
  root.render(<App />)
}

void start()
