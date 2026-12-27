import { atlas, makeScene } from './render/scene'
import { examples, fixture } from './data/examples'
import { generate } from './world/generate'
import { FPS } from './render/ambient'
import { surface } from './render/pixels'
import './style.css'
await atlas.decode()
const id = new URLSearchParams(window.location.search).get('example')
const scene = makeScene(generate(fixture(examples.find((e) => e.id === id)?.id ?? 'steady')))
const p = surface()
scene.draw(p, 0)
document.getElementById('root')!.replaceChildren(p.canvas)
let frame = 0
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const timer = setInterval(() => scene.draw(p, ++frame / FPS), 1000 / FPS)
  if (import.meta.hot) import.meta.hot.dispose(() => clearInterval(timer))
}
