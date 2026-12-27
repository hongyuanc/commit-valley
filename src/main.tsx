import { createRoot } from 'react-dom/client'
import '@fontsource/jersey-10/latin.css'
import App from './App'
import { atlas } from './render/scene'
import './style.css'
import './layout.css'

await atlas.decode()
createRoot(document.getElementById('root')!).render(<App />)
