import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  type Ref,
  useRef,
  useState,
  type PointerEvent,
} from 'react'
import {
  CrosshairsIcon,
  DashIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  ScreenFullIcon,
  ScreenNormalIcon,
} from '@primer/octicons-react'
import { frames } from '../art/atlas'
import { HEIGHT, WIDTH } from '../world/model'
import { type Scene } from '../render/scene'
import { FPS } from '../render/ambient'
import { Landmark } from './Landmark'
import { targets, screenX } from './targets'
import { clamp, home, maxZoom, minZoom, move, zoomAt, type Size } from './Camera'
import { countLabel, span, title } from './landmarks'
import { place } from '../world/discovery'
import type { Pin, Visit } from './visits'
type Position = { x: number; y: number }

function useSize() {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<Size>({ width: 0, height: 0 })
  useLayoutEffect(() => {
    const node = ref.current!
    const read = () => setSize({ width: node.clientWidth, height: node.clientHeight })
    read()
    const observer = new ResizeObserver(read)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  return { ref, size }
}

function useMotion() {
  const [playing, setPlaying] = useState(
    () => !matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setPlaying(!media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return { playing, toggle: () => setPlaying((value) => !value) }
}

function Drawing({ scene, playing, pin }: { scene: Scene; playing: boolean; pin?: Pin }) {
  const arrow = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const time = useRef(0)
  useLayoutEffect(() => {
    const p = canvas.current!.getContext('2d')!
    let frame = 0
    let last = performance.now()
    function paint() {
      const t = time.current / FPS
      scene.draw(p, t)
      if (!pin || !arrow.current) return
      const spot =
        pin.reward === 'dragon' || pin.reward === 'airship'
          ? (place(scene.world, pin.reward, t) ?? pin)
          : pin
      const [x, y] = spot.at
      arrow.current.style.left = (100 * screenX(scene.world, x)) / WIDTH + '%'
      arrow.current.style.top = 'max(0px, calc(' + (100 * (y - spot.height)) / HEIGHT + '% - 15px))'
    }
    paint()
    if (!playing) return
    const tick = (now: number) => {
      if (now - last >= 1000 / FPS) {
        time.current++
        paint()
        last = now - ((now - last) % (1000 / FPS))
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, scene, pin])
  return (
    <>
      <canvas ref={canvas} width={WIDTH} height={HEIGHT} aria-hidden="true" />
      {pin && <i className="pin" ref={arrow} aria-hidden="true" />}
    </>
  )
}

export type MapControl = { visit: (site: Visit) => void }
interface ViewProps {
  ref: Ref<MapControl>
  covered: boolean
  scene: Scene
  focus: boolean
  onFocus: () => void
}

export function WorldView({ scene, focus, onFocus, covered, ref: control }: ViewProps) {
  const { ref, size } = useSize()
  const { playing, toggle } = useMotion()
  const [camera, setCamera] = useState(home)
  const [selected, select] = useState<Visit | null>(null)
  useImperativeHandle(
    control,
    () => ({
      visit(site) {
        setCamera(home)
        select(site)
        requestAnimationFrame(() =>
          document.getElementById('landmark')?.focus({ preventScroll: true }),
        )
      },
    }),
    [],
  )
  const pointers = useRef(new Map<number, Position>())
  const dragged = useRef(false)
  function closeNote() {
    if (document.activeElement?.closest('#landmark')) {
      const button = ref.current?.querySelector<HTMLButtonElement>('.site[aria-pressed="true"]')
      const target = button ?? ref.current
      target?.focus({ preventScroll: true })
    }
    select(null)
  }
  const start = useRef<Position>({ x: 0, y: 0 })
  const world = scene.world
  // Fit the whole silhouette and reserve space for desktop controls. Prefer
  // integer device pixels where a small adjustment suffices.
  const landscape = window.innerWidth > window.innerHeight
  const compact =
    window.innerWidth >= 540 && window.innerHeight < (window.innerWidth <= 800 ? 700 : 600)
  const reserve = compact
    ? 116
    : size.width > 800 && landscape
      ? 118 + Math.max(0, size.width - 1175) * 0.14
      : 0
  const available = size.width - reserve
  const stage = world.progress.stage.level
  const closeUp = stage === 1 ? (world.land.crossings.length ? 1.48 : 1.84) : stage === 2 ? 1.33 : 1
  const framing = size.width <= 660 && size.height > size.width * 0.55 ? closeUp : 1
  const limit = Math.min((available * framing) / WIDTH, size.height / (framing > 1 ? 217 : HEIGHT))
  const nearest = Math.floor(limit * devicePixelRatio) / devicePixelRatio
  const fit = nearest > limit * 0.91 ? nearest : limit
  const image = { width: Math.round(WIDTH * fit), height: Math.round(HEIGHT * fit) }
  const { x, y, zoom } = camera
  const w = Math.round(image.width * zoom)
  const h = Math.round(image.height * zoom)
  const left = Math.round((size.width - w) / 2 + x)
  const top = Math.round((size.height - h) / 2 + y)

  useLayoutEffect(() => {
    setCamera(home)
    select(null)
  }, [scene, focus, size.width, size.height])

  useEffect(() => {
    const node = ref.current!
    function wheel(e: WheelEvent) {
      if (Math.abs(e.deltaY) < 0.5) return
      e.preventDefault()
      const rect = node.getBoundingClientRect()
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : 1)
      const scale = Math.exp(clamp(-delta * (e.ctrlKey ? 0.009 : 0.002), -0.35, 0.35))
      setCamera((c) =>
        zoomAt(
          c,
          scale,
          image,
          e.clientX - rect.left - rect.width / 2,
          e.clientY - rect.top - rect.height / 2,
        ),
      )
      select(null)
    }
    node.addEventListener('wheel', wheel, { passive: false })
    return () => node.removeEventListener('wheel', wheel)
  }, [ref, image.width, image.height])

  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (
        e.key !== 'Escape' ||
        (e.target instanceof HTMLInputElement && e.target.type !== 'range') ||
        document.querySelector('dialog[open]')
      )
        return
      if (selected) closeNote()
      else if (focus) onFocus()
      else setCamera(home)
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [focus, onFocus, selected])

  function down(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return
    const current = { x: e.clientX, y: e.clientY }
    const node = e.target as Element
    node.setPointerCapture(e.pointerId)
    if (!pointers.current.size) {
      start.current = current
      dragged.current = false
    }
    pointers.current.set(e.pointerId, current)
  }

  function drag(e: PointerEvent<HTMLDivElement>) {
    const prev = pointers.current.get(e.pointerId)
    if (!prev) return
    const x = e.clientX,
      y = e.clientY
    if (
      !dragged.current &&
      pointers.current.size === 1 &&
      Math.hypot(x - start.current.x, y - start.current.y) < 4
    )
      return
    dragged.current = true
    select(null)
    pointers.current.set(e.pointerId, { x, y })
    const other = Array.from(pointers.current).find(([id]) => id !== e.pointerId)?.[1]
    if (!other) {
      setCamera((c) => move(c, x - prev.x, y - prev.y, image))
    } else {
      const rect = e.currentTarget.getBoundingClientRect()
      const ratio =
        Math.hypot(x - other.x, y - other.y) /
        Math.max(1, Math.hypot(prev.x - other.x, prev.y - other.y))
      const mx = (prev.x + other.x) / 2 - rect.left - rect.width / 2
      const my = (prev.y + other.y) / 2 - rect.top - rect.height / 2
      setCamera((c) =>
        move(zoomAt(c, ratio, image, mx, my), (x - prev.x) / 2, (y - prev.y) / 2, image),
      )
    }
  }

  const zoomBy = (factor: number) => {
    select(null)
    setCamera((c) => zoomAt(c, factor, image))
  }
  const reset = () => {
    setCamera(home)
    select(null)
  }
  const key = (key: string) => {
    const step = 42
    if (key === '+' || key === '=') zoomBy(1.3)
    else if (key === '-') zoomBy(1 / 1.3)
    else if (key === 'Home' || key === '0') reset()
    else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) {
      select(null)
      setCamera((c) =>
        move(
          c,
          key === 'ArrowLeft' ? step : key === 'ArrowRight' ? -step : 0,
          key === 'ArrowUp' ? step : key === 'ArrowDown' ? -step : 0,
          image,
        ),
      )
    } else return false
    return true
  }
  function notePosition(site: Visit) {
    const center = left + (w * screenX(world, site.at[0])) / WIDTH
    const foot = top + (h * site.at[1]) / HEIGHT
    const crown = foot - (h * (site.kind ? frames[site.kind][3] : site.height)) / HEIGHT
    const room = (size.width < 600 ? 157 : 174) + (site.reward || site.kind === 'scaffold' ? 30 : 0)
    if (
      size.width >= 540 &&
      (compact || (size.height < room * 2 && foot + room > size.height && crown < room))
    ) {
      const pad = compact ? 9 : Math.min(85, (size.width - 510) / 2)
      return {
        x: center < size.width / 2 ? size.width - 252 - pad : pad,
        y: Math.max(9, (size.height - room) / 2),
      }
    }
    let y = crown > room + 20 ? crown - room - 15 : foot + 8
    // On a phone, use the open sky opposite the selected landmark.
    if (size.width < 600 && size.height - h > 130) {
      y = foot < size.height / 2 ? top + h + 3 : top - room
    }
    return {
      x: clamp(center - 126, 8, size.width - 260),
      y: clamp(y, 9, size.height - room),
    }
  }
  return (
    <main className="world-view" aria-label="Explore your valley">
      <div
        className="viewport"
        ref={ref}
        role="group"
        aria-label="Interactive pixel village"
        aria-describedby="explore-help"
        tabIndex={0}
        onKeyDown={(event) => {
          if (key(event.key)) event.preventDefault()
        }}
        onPointerDown={down}
        onPointerMove={drag}
        onPointerUp={(e) => pointers.current.delete(e.pointerId)}
        onPointerCancel={(e) => pointers.current.delete(e.pointerId)}
        onClick={(e) => {
          if (!(e.target as Element).closest('button')) select(null)
        }}
      >
        <div className="map" style={{ left, top, width: w, height: h }}>
          <Drawing
            key={world.seed}
            scene={scene}
            playing={playing && !covered}
            pin={selected?.kind === null ? selected : undefined}
          />
          {targets(world, w, h).map(({ site, x, y, width, height }) => {
            const label =
              title(site.kind) + ', ' + span(site.chapter) + ', ' + countLabel(site.chapter.total)
            return (
              <button
                key={site.chapter.index}
                className="site"
                aria-label={label}
                aria-pressed={selected === site}
                aria-controls={selected === site ? 'landmark' : undefined}
                style={{ left: x, top: y, width, height }}
                onClick={(e) => {
                  if (e.detail !== 0 && dragged.current) return
                  select(selected === site ? null : site)
                  if (e.detail === 0)
                    requestAnimationFrame(() =>
                      document.getElementById('landmark')?.focus({ preventScroll: true }),
                    )
                }}
                onFocus={(e) => {
                  if (e.currentTarget.matches(':focus-visible')) setCamera(home)
                }}
              />
            )
          })}
        </div>
        <p className="sr-only" id="explore-help">
          Drag or use arrow keys to pan. Scroll or use plus and minus to zoom. Press zero to reset.
          Select a landmark to explore its contribution history.
        </p>
      </div>
      {selected && (
        <Landmark
          key={(selected.kind ?? selected.reward) + '-' + selected.chapter.index}
          site={selected}
          world={world}
          {...notePosition(selected)}
          close={closeNote}
        />
      )}
      {!focus && zoom === 1 && !selected && size.height - h > 92 && (
        <div className="touch-help" aria-hidden="true">
          Tap a landmark · Pinch to zoom
        </div>
      )}
      <div className="tools" role="group" aria-label="View controls">
        <div className="tool-group paper">
          <button
            aria-label="Zoom in"
            title="Zoom in (+)"
            disabled={zoom >= maxZoom}
            onClick={() => zoomBy(1.35)}
          >
            <PlusIcon size={21} />
          </button>
          <button
            aria-label="Zoom out"
            title="Zoom out (−)"
            disabled={zoom <= minZoom}
            onClick={() => zoomBy(1 / 1.35)}
          >
            <DashIcon size={21} />
          </button>
          <button aria-label="Reset view" title="Reset view (0)" onClick={reset}>
            <CrosshairsIcon size={19} />
          </button>
        </div>
        <div className="tool-group paper">
          <button
            aria-label={playing ? 'Pause animation' : 'Play animation'}
            title={playing ? 'Pause animation' : 'Play animation'}
            onClick={toggle}
          >
            {playing ? <PauseIcon size={18} /> : <PlayIcon size={19} />}
          </button>
          <button
            aria-label={focus ? 'Exit focus view' : 'Focus view'}
            title={focus ? 'Exit focus view (Esc)' : 'Focus view'}
            onClick={onFocus}
          >
            {focus ? <ScreenNormalIcon size={19} /> : <ScreenFullIcon size={19} />}
          </button>
        </div>
      </div>
    </main>
  )
}
