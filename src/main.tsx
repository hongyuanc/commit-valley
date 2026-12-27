import { atlas, makeScene } from './render/scene'
import { examples, fixture } from './data/examples'
import { generate } from './world/generate'
import './style.css'
await atlas.decode()
const id = new URLSearchParams(window.location.search).get('example')
const sample = makeScene(generate(fixture(examples.find((e) => e.id === id)?.id ?? 'steady')))
document.getElementById('root')!.replaceChildren(sample)
