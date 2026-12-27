import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/jersey-10/latin.css'
import './style.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <main>
      <h1>Commit Valley</h1>
      <p>Grow a little world, one commit at a time.</p>
    </main>
  </StrictMode>,
)
