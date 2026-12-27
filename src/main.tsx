import { atlas, makeScene } from './render/scene'
import { study } from './world/study'
import './style.css'
await atlas.decode()
const sample = makeScene(study())
document.getElementById('root')!.replaceChildren(sample)
