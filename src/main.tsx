import { createRoot } from 'react-dom/client'
import '@fontsource/jersey-10/latin.css'
import { Startup } from './ui/Startup'
import './style.css'
import './layout.css'
import './chronicle.css'
import './export.css'
import './themes.css'
import './archipelago.css'

createRoot(document.getElementById('root')!).render(<Startup />)
