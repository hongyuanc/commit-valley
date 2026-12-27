import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  ArrowUpRightIcon,
  BookIcon,
  ChevronDownIcon,
  DownloadIcon,
  MarkGithubIcon,
  XIcon,
} from '@primer/octicons-react'
import { calendar, validLogin, type Calendar } from './data/calendar'
import { examples, fixture, type Example } from './data/examples'
import { generate } from './world/generate'
import { makeScene } from './render/scene'
import { Pixel, Mini } from './ui/icons'
import { WorldView } from './ui/WorldView'
import { Examples } from './ui/Examples'
import { Guide } from './ui/Guide'
import { Export } from './ui/Export'

const params = new URLSearchParams(location.search)
const initial = examples.find((e) => e.id === params.get('example'))?.id ?? 'steady'
const initialUser = params.get('user') ?? ''
const source = 'https://github.com/hongyuanc/commit-valley'
type Dialog = 'examples' | 'guide' | 'export' | null
type Selection = { example: Example | null; data: Calendar }

function Stat({
  icon,
  value,
  label,
}: {
  icon: 'sprout' | 'sun' | 'flame'
  value: number
  label: string
}) {
  return (
    <div className="stat">
      <Pixel name={icon} size={28} />
      <div>
        <b>{value.toLocaleString('en-US')}</b>
        <span>{label}</span>
      </div>
    </div>
  )
}

export default function App() {
  const [selection, setSelection] = useState<Selection>(() => ({
    example: initial,
    data: fixture(initial),
  }))
  const [username, setUsername] = useState(initialUser)
  const [modal, setModal] = useState<Dialog>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [focus, setFocus] = useState(false)
  const request = useRef<AbortController | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const scene = useMemo(() => makeScene(generate(selection.data)), [selection])
  const { world } = scene
  const { stats } = world
  const example = examples.find((e) => e.id === selection.example)
  const name = example?.name ?? '@' + world.login
  const close = () => setModal(null)

  function showExample(id: Example) {
    request.current?.abort()
    setBusy(false)
    setError('')
    setUsername('')
    setSelection({ data: fixture(id), example: id })
    history.replaceState(null, '', '?example=' + id)
    close()
  }

  async function lookup(raw: string) {
    const login = raw.trim().replace(/^@/, '')
    if (!validLogin(login)) {
      setError('Enter a GitHub username using 1–39 letters, numbers or single hyphens.')
      input.current?.focus()
      return
    }
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setError('')
    setBusy(true)
    try {
      const res = await fetch('/api/calendar?username=' + encodeURIComponent(login), {
        signal: controller.signal,
      })
      const body = await res.json()
      if (controller.signal.aborted) return
      if (!res.ok) {
        setError(body.error ?? 'GitHub is unavailable. Please try again.')
        return
      }
      const data = calendar(body.login, body.days)
      setSelection({ example: null, data })
      setUsername(data.login)
      history.replaceState(null, '', '?user=' + data.login)
      input.current?.blur()
    } catch {
      if (!controller.signal.aborted)
        setError('Could not reach GitHub. Check your connection or try an example.')
    } finally {
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  useEffect(() => {
    if (initialUser) void lookup(initialUser)
    return () => request.current?.abort()
  }, [])
  const submit = (e: FormEvent) => {
    e.preventDefault()
    void lookup(username)
  }

  return (
    <div className={'app' + (focus ? ' focus' : '')}>
      <header hidden={focus}>
        <div className="brand">
          <h1>
            Commit Valley
            <span className="shoot">
              <Pixel name="leaf" size={38} />
            </span>
          </h1>
          <p>Grow a little world, one commit at a time.</p>
        </div>
        <div className="top-links">
          <button
            className="top-link bare"
            onClick={() => setModal('guide')}
            aria-label="How it works"
          >
            <BookIcon size={21} />
            <span>How it works</span>
          </button>
          <a
            href={source}
            className="top-link"
            aria-label="GitHub repository"
            target="_blank"
            rel="noreferrer"
          >
            <MarkGithubIcon size={21} />
            <span>GitHub</span>
            <ArrowUpRightIcon size={15} />
          </a>
        </div>
        <form onSubmit={submit} noValidate aria-label="Generate a valley">
          <div className="search paper">
            <label htmlFor="username" className="sr-only">
              GitHub username
            </label>
            <MarkGithubIcon size={22} />
            <input
              id="username"
              ref={input}
              name="username"
              type="text"
              placeholder="GitHub username"
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="none"
              value={username}
              aria-invalid={!!error}
              aria-describedby={error ? 'lookup-error' : undefined}
              readOnly={busy}
              onChange={(e) => {
                setUsername(e.target.value)
                setError('')
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setError('')
              }}
            />
            <button type="submit" className="action green" disabled={busy}>
              {busy ? <span className="loader" /> : <Pixel name="spark" size={18} />}
              {busy ? 'Growing…' : 'Generate'}
            </button>
          </div>
          {error && (
            <div className="error paper" role="alert" id="lookup-error">
              {error}
              <button
                type="button"
                className="bare"
                aria-label="Dismiss error"
                onClick={() => setError('')}
              >
                <XIcon size={17} />
              </button>
            </div>
          )}
        </form>
      </header>
      <WorldView scene={scene} focus={focus} onFocus={() => setFocus((v) => !v)} />
      <footer hidden={focus}>
        <div className="dock paper">
          <button
            className="selection bare"
            onClick={() => setModal('examples')}
            aria-haspopup="dialog"
          >
            <Mini kind={example?.icon ?? world.sites[0].kind} size={48} />
            <span>
              <small>{example ? 'Example world' : 'GitHub world'}</small>
              <strong title={name}>{name}</strong>
              <span className="sr-only"> · Choose example world</span>
            </span>
            <ChevronDownIcon size={18} />
          </button>
          <div className="stats">
            <Stat icon="sprout" value={stats.total} label="Contributions" />
            <Stat icon="sun" value={stats.active} label="Active days" />
            <Stat icon="flame" value={stats.best} label="Longest streak" />
          </div>
          <button
            className="action export"
            disabled={busy}
            aria-haspopup="dialog"
            onClick={() => setModal('export')}
          >
            <DownloadIcon size={19} />
            Export
          </button>
        </div>
        <div className="hints" aria-hidden="true">
          Drag to pan <i /> Scroll to zoom <i /> Select a landmark
        </div>
      </footer>
      <p className="sr-only" aria-live="polite">
        {busy
          ? 'Fetching the contribution calendar'
          : (example ? 'Example world ' : 'GitHub world ') +
            name +
            ', ' +
            stats.total +
            ' contributions'}
      </p>
      {modal === 'guide' && <Guide close={close} />}
      {modal === 'examples' && (
        <Examples current={selection.example} pick={showExample} close={close} />
      )}
      {modal === 'export' && <Export scene={scene} close={close} />}
    </div>
  )
}
