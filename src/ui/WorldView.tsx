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
import { siteHeight } from '../world/skyline'
import { HEIGHT, WIDTH } from '../world/model'
import { type Scene } from '../render/scene'
import { FPS } from '../render/ambient'
import { Landmark } from './Landmark'
import { targets, screenX } from './targets'
import { align, clamp, home, move, pixelView, step, zoomAt, type Camera } from './Camera'
import { countLabel, landmark, span } from './landmarks'
import { place } from '../world/discovery'
import type { Pin, Visit } from './visits'
type Position = { x: number; y: number }

function useSize() {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({
    width: 0,
    height: 0,
    left: 0,
    top: 0,
    density: window.devicePixelRatio,
  })
  useLayoutEffect(() => {
    const node = ref.current!
    let resolution: MediaQueryList
    function read() {
      const { width, height, left, top } = node.getBoundingClientRect()
      const density = window.devicePixelRatio
      setSize({ width, height, left, top, density })
      resolution?.removeEventListener('change', read)
      resolution = matchMedia('(resolution: ' + density + 'dppx)')
      resolution.addEventListener('change', read)
    }
    read()
    const observer = new ResizeObserver(read)
    observer.observe(node)
    window.addEventListener('resize', read)
    return () => {
      observer.disconnect()
      resolution.removeEventListener('change', read)
      window.removeEventListener('resize', read)
    }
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

function Drawing({
  scene,
  playing,
  pin,
  scale,
}: {
  scene: Scene
  playing: boolean
  pin?: Pin
  scale: [number, number]
}) {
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
      <canvas
        ref={canvas}
        style={{ transform: 'scale(' + scale.join(',') + ')' }}
        width={WIDTH}
        height={HEIGHT}
        aria-hidden="true"
      />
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
  const [selection, select] = useState<Visit | null>(null)
  // A newly visited island may have fewer chapters than the previous one.
  const selected =
    selection && scene.world.periods[selection.chapter.index] === selection.chapter
      ? selection
      : null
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
  const pinch = useRef<{ camera: Camera; origin: Position; span: number } | null>(null)
  // Keep the silhouette clear of the tools on either side.
  const landscape = window.innerWidth > window.innerHeight
  const compact =
    window.innerWidth >= 540 && window.innerHeight < (window.innerWidth <= 800 ? 700 : 600)
  const reserve = compact
    ? 116
    : size.width > 800 && landscape
      ? 120 + Math.max(0, size.width - 1240) * 0.14
      : 0
  const available = size.width - reserve
  const stage = world.progress.stage.level
  const closeUp = stage === 1 ? (world.land.crossings.length ? 1.06 : 1.53) : stage === 2 ? 1.04 : 1
  const framing = size.width <= 660 && size.height > size.width * 0.55 ? closeUp : 1
  const limit = Math.min((available * framing) / WIDTH, size.height / (framing > 1 ? 261 : HEIGHT))
  const image = pixelView(limit || 1, size.density)
  const { x, y, zoom } = camera
  const w = Math.round(image.width * zoom * size.density) / size.density
  const h = Math.round(image.height * zoom * size.density) / size.density
  const left = align((size.width - w) / 2 + x, size.left, size.density)
  const top = align((size.height - h) / 2 + y, size.top, size.density)

  useLayoutEffect(() => {
    pinch.current = null
    pointers.current.clear()
    setCamera(home)
    select(null)
  }, [world.sites, focus, size.width, size.height, size.density])

  useEffect(() => {
    const node = ref.current!
    let scroll = 0
    let last = 0
    function wheel(e: WheelEvent) {
      if (Math.abs(e.deltaY) < 0.5) return
      e.preventDefault()
      const rect = node.getBoundingClientRect()
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : 1)
      if (e.timeStamp - last > 180 || scroll * delta < 0) scroll = 0
      last = e.timeStamp
      scroll += delta
      if (Math.abs(scroll) < (e.ctrlKey ? 12 : 64)) return
      scroll = 0
      setCamera((c) =>
        zoomAt(
          c,
          step(image.stops, c.zoom, delta < 0 ? 1 : -1) / c.zoom,
          image,
          e.clientX - rect.left - rect.width / 2,
          e.clientY - rect.top - rect.height / 2,
        ),
      )
      select(null)
    }
    node.addEventListener('wheel', wheel, { passive: false })
    return () => node.removeEventListener('wheel', wheel)
  }, [ref, image.width, image.height, size.density])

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
    if (pointers.current.size === 2) {
      const [a, b] = Array.from(pointers.current.values())
      pinch.current = {
        camera,
        origin: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        span: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      }
      dragged.current = true
    }
  }

  function release(e: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(e.pointerId)
    pinch.current = null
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
    } else if (pinch.current) {
      const initial = pinch.current
      const rect = e.currentTarget.getBoundingClientRect()
      const ratio = Math.hypot(x - other.x, y - other.y) / initial.span
      const mx = initial.origin.x - rect.left - rect.width / 2
      const my = initial.origin.y - rect.top - rect.height / 2
      const closer = zoomAt(initial.camera, ratio, image, mx, my)
      setCamera(
        move(
          closer,
          (x + other.x) / 2 - initial.origin.x,
          (y + other.y) / 2 - initial.origin.y,
          image,
        ),
      )
    }
  }

  const zoomBy = (direction: 1 | -1) => {
    select(null)
    setCamera((c) => zoomAt(c, step(image.stops, c.zoom, direction) / c.zoom, image))
  }
  const native = () => {
    select(null)
    setCamera({ ...home, zoom: image.native })
  }
  const reset = () => {
    setCamera(home)
    select(null)
  }
  const key = (key: string) => {
    const step = 42
    if (key === '+' || key === '=') zoomBy(1)
    else if (key === '-') zoomBy(-1)
    else if (key === '1') native()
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
    const crown = foot - (h * (site.kind ? siteHeight(world, site) : site.height)) / HEIGHT
    const room = (size.width < 600 ? 157 : 174) + (site.reward || site.kind === 'scaffold' ? 30 : 0)
    // Leave the entire pin visible above the roof. When neither side fits,
    // dock the chapter at the opposite edge instead of clamping it over the site.
    const above = crown - room - 20
    const below = foot + 8
    if (size.width >= 540 && (compact || (above < 9 && below + room > size.height))) {
      const pad = compact ? 9 : Math.min(85, (size.width - 510) / 2)
      return {
        x: center < size.width / 2 ? size.width - 252 - pad : pad,
        y: Math.max(9, (size.height - room) / 2),
      }
    }
    let y = above >= 9 ? above : below
    // On a phone, use the open sky opposite the selected landmark.
    if (size.width < 600 && size.height - h > 130) {
      y = foot < size.height / 2 ? top + h + 3 : top - room
    }
    return {
      x: center - 126,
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
          if (!event.metaKey && !event.ctrlKey && !event.altKey && key(event.key))
            event.preventDefault()
        }}
        onPointerDown={down}
        onPointerMove={drag}
        onPointerUp={release}
        onPointerCancel={release}
        onClick={(e) => {
          if (!(e.target as Element).closest('button')) select(null)
        }}
      >
        <div className="map" style={{ left, top, width: w, height: h }}>
          <Drawing
            key={world.seed}
            scene={scene}
            playing={playing && !covered}
            scale={[w / WIDTH, h / HEIGHT]}
            pin={selected?.kind === null ? selected : undefined}
          />
          {targets(world, w, h).map(({ site, x, y, width, height }) => {
            const label =
              landmark(world, site).name +
              ', ' +
              span(site.chapter) +
              ', ' +
              countLabel(site.chapter.total)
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
          Drag or use arrow keys to pan. Scroll or use plus and minus to zoom. Press 1 for native
          pixels or 0 to reset. Select a landmark to explore its contribution history.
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
            disabled={zoom >= image.stops.at(-1)!}
            onClick={() => zoomBy(1)}
          >
            <PlusIcon size={21} />
          </button>
          <button
            aria-label="Zoom out"
            title="Zoom out (−)"
            disabled={zoom <= image.stops[0]}
            onClick={() => zoomBy(-1)}
          >
            <DashIcon size={21} />
          </button>
          <button aria-label="Reset view" title="Reset view (0)" onClick={reset}>
            <CrosshairsIcon size={19} />
          </button>
        </div>
        <div className="tool-group paper">
          <button
            className="native"
            aria-label="1:1 native pixels"
            aria-keyshortcuts="1"
            title="One screen pixel per artwork pixel (1)"
            onClick={native}
          >
            1:1
          </button>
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
