import { skyFor } from './render/skies'
import { isBiome, type Biome } from './world/biomes'
import { personalize, type Personal } from './world/personal'
import { Appearance } from './ui/Theme'
import { ThemeSwitch } from './ui/ThemeSwitch'
import { rememberTheme } from './data/appearance'
import { themeName, type Theme } from './world/themes'
import {
  useLayoutEffect,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
} from 'react'
import {
  ArrowUpRightIcon,
  BookIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  DownloadIcon,
  MarkGithubIcon,
  XIcon,
} from '@primer/octicons-react'
import { validLogin } from './data/calendar'
import { examples } from './data/examples'
import {
  fromGitHub,
  keep,
  provenance,
  retrieve,
  sample,
  stored,
  type WorldSelection,
} from './data/books'
import { Chronicle } from './ui/Chronicle'
import { Crest } from './ui/Crest'
import { nextStage, progression, catalog, type Unlock } from './world/progression'
import { generate } from './world/generate'
import { makeScene } from './render/scene'
import { Pixel, Mini } from './ui/icons'
import { WorldView, type MapControl } from './ui/WorldView'
import { Examples } from './ui/Examples'
import { Guide } from './ui/Guide'
import { Export } from './ui/Export'
import { repository } from './export/profile'

const params = new URLSearchParams(location.search)
const initial = examples.find((e) => e.id === params.get('example'))?.id ?? 'steady'
const initialUser = params.get('user') ?? ''
const requested = params.get('biome')
const initialBiome = isBiome(requested) ? requested : undefined
const visitor = params.get('grow') === '1'
type Dialog = 'examples' | 'guide' | 'export' | 'chronicle' | 'growth' | null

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

export default function App({ initialTheme }: { initialTheme: Theme }) {
  const [theme, setTheme] = useState(initialTheme)
  const [selection, setSelection] = useState<WorldSelection>(() => {
    const value = sample(initial)
    if (initialBiome) value.data.personal = { biome: initialBiome }
    return value
  })
  const [username, setUsername] = useState(initialUser)
  const [modal, setModal] = useState<Dialog>(null)
  const [busy, setBusy] = useState(false)
  const [discoveries, celebrate] = useState<Unlock[]>([])
  const [error, setError] = useState('')
  const [focus, setFocus] = useState(false)
  const map = useRef<MapControl>(null)
  const request = useRef<AbortController | null>(null)
  const input = useRef<HTMLInputElement>(null)
  // The calendar, milestones and hit targets stay identical during a
  // theme change. Only the artwork needs to be prepared again.
  const { login, days, history: record, personal } = selection.data
  const layout = useMemo(() => generate({ login, days }, record), [login, days, record])
  const scene = useMemo(
    () => makeScene(personalize({ ...layout, theme }, personal)),
    [layout, theme, personal],
  )
  useLayoutEffect(() => {
    const query = new URLSearchParams(location.search)
    if (personal?.biome) query.set('biome', personal.biome)
    else query.delete('biome')
    if (
      query.has('biome') ||
      theme !== 'meadow' ||
      query.has('theme') ||
      query.has('example') ||
      query.has('user')
    ) {
      query.set('theme', theme)
      history.replaceState(null, '', '?' + query)
    }
  }, [selection, theme])
  function switchTheme(next: Theme) {
    rememberTheme(next)
    setTheme(next)
  }
  const { world } = scene
  const hour = world.personal?.light ?? 'morning'
  const { rightSun } = scene
  const skySuffix = hour + (rightSun ? '-right' : '')
  useEffect(() => {
    if (hour !== 'morning')
      void Promise.allSettled([
        skyFor(theme, 'sky', hour, rightSun),
        skyFor(theme, 'phone', hour, rightSun),
      ])
  }, [theme, hour, rightSun])
  const { scores: stats, stage } = world.progress
  const next = nextStage(world.progress)
  const example = examples.find((e) => e.id === selection.example)
  const name = example?.name ?? '@' + world.login
  const close = () => setModal(null)

  function openDialog(dialog: NonNullable<Dialog>) {
    return (event: MouseEvent<HTMLButtonElement>) => {
      // WebKit needn't focus a button on a pointer click. Give the dialog
      // a reliable return target even when switching to keyboard navigation.
      event.currentTarget.focus({ preventScroll: true })
      setModal(dialog)
    }
  }

  function choose(value: WorldSelection, skin?: Theme) {
    if (skin) setTheme(skin)
    request.current?.abort()
    setBusy(false)
    setError('')
    setUsername(value.example ? '' : value.data.login)
    setSelection(value)
    celebrate([])
    history.replaceState(null, '', value.example ? '?example=' + value.example : location.pathname)
    close()
  }

  function customize(value: Personal) {
    const data = { ...selection.data, personal: value }
    if (selection.source === 'github' || selection.source === 'saved') {
      const latest = stored(login)
      if (latest) keep({ ...latest, personal: value })
    }
    setSelection({ ...selection, data })
  }

  async function lookup(raw: string, biome?: Biome) {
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
      const snapshot = await retrieve(login, controller.signal)
      const previous = stored(snapshot.login)
      const data = fromGitHub(snapshot, previous)
      if (controller.signal.aborted) return
      if (previous) {
        const before = progression(previous.history)
        const now = progression(data.history)
        celebrate(catalog.filter((g) => now.earned[g.id] && !before.earned[g.id]))
      } else celebrate([])
      keep(data)
      if (biome) data.personal = { ...data.personal, biome }
      setSelection({ source: 'github', example: null, data })
      setUsername(data.login)
      history.replaceState(null, '', '?user=' + data.login)
      input.current?.blur()
    } catch (err) {
      if (!controller.signal.aborted)
        setError(
          err instanceof Error ? err.message : 'Could not read this calendar. Please try again.',
        )
    } finally {
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  useEffect(() => {
    if (initialUser) void lookup(initialUser, initialBiome)
    else if (visitor) input.current?.focus({ preventScroll: true })
    return () => request.current?.abort()
  }, [])
  const submit = (e: FormEvent) => {
    e.preventDefault()
    void lookup(username)
  }

  return (
    <Appearance value={theme}>
      <div
        data-theme={theme}
        data-hour={hour}
        style={
          hour === 'morning'
            ? undefined
            : ({
                '--hour-sky': 'var(--' + theme + '-sky-' + skySuffix + ')',
                '--hour-phone': 'var(--' + theme + '-phone-' + skySuffix + ')',
              } as React.CSSProperties)
        }
        className={'app' + (focus ? ' focus' : '')}
      >
        <header hidden={focus}>
          <div className="brand">
            <h1>
              Commit Valley
              <span className="shoot">
                <Pixel name="leaf" size={38} />
              </span>
            </h1>
            <p>
              {visitor && example
                ? 'Grow a live village in your README.'
                : 'Grow a little world, one commit at a time.'}
            </p>
          </div>
          <div className="top-links">
            <button
              className="top-link bare"
              title="How it works"
              onClick={openDialog('guide')}
              aria-label="How it works"
            >
              <BookIcon size={21} />
              <span>How it works</span>
            </button>
            <a
              href={repository}
              className="top-link"
              aria-label="GitHub repository"
              title="GitHub repository"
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
          <ThemeSwitch pick={switchTheme} />
        </header>
        <WorldView
          ref={map}
          covered={modal !== null}
          scene={scene}
          focus={focus}
          onFocus={() => setFocus((v) => !v)}
        />
        <footer hidden={focus}>
          <div className="dock paper">
            <button
              className="selection bare"
              data-example={example?.id}
              onClick={openDialog('examples')}
              aria-haspopup="dialog"
            >
              <Mini kind={world.sites[0].kind} size={48} />
              <span>
                <small>{provenance[selection.source]}</small>
                <strong title={name}>{name}</strong>
                <span className="sr-only"> · Choose world</span>
              </span>
              <ChevronDownIcon size={18} />
            </button>
            <button
              className="bare chronicle-open"
              aria-label={
                'Valley Chronicle · ' +
                stage.name +
                (discoveries.length ? ' · ' + discoveries.length + ' new' : '')
              }
              aria-haspopup="dialog"
              onClick={openDialog('chronicle')}
              disabled={busy}
            >
              {discoveries.length > 0 && (
                <span className="news" role="status">
                  +{discoveries.length}
                  <span className="sr-only"> new achievements</span>
                </span>
              )}
              <Crest value={world.identity} />
              <span>
                <small>
                  Chronicle <ChevronRightIcon size={12} />
                </small>
                <strong className={stage.level === 5 ? 'long-stage' : undefined}>
                  {stage.name}
                </strong>
                <i>
                  <i style={{ width: (next ? (100 * stats.growth) / next.at : 100) + '%' }} />
                </i>
              </span>
            </button>
            <div className="stats" role="group" aria-label="All recorded activity">
              <Stat icon="sprout" value={stats.total} label="Contributions" />
              <Stat icon="sun" value={stats.active} label="Active days" />
              <Stat icon="flame" value={stats.weeks} label="Active weeks" />
            </div>
            <button
              className="action export"
              aria-label="Export"
              disabled={busy}
              aria-haspopup="dialog"
              onClick={openDialog('export')}
            >
              <DownloadIcon size={19} />
              <span>Export</span>
            </button>
          </div>
          <div className="hints" aria-hidden="true">
            Drag to pan <i /> Scroll to zoom <i /> Select a landmark
          </div>
        </footer>
        <p className="sr-only" aria-live="polite">
          {busy
            ? 'Fetching the contribution calendar'
            : provenance[selection.source] +
              ' ' +
              name +
              ', ' +
              stats.total +
              ' recorded contributions in the ' +
              stage.name +
              ' · ' +
              themeName[theme]}
        </p>
        {modal === 'guide' && <Guide close={close} />}
        {modal === 'examples' && (
          <Examples
            world={world}
            setBiome={(biome) => {
              customize({ ...personal, biome })
              close()
            }}
            current={selection}
            pick={choose}
            close={close}
          />
        )}
        {modal === 'chronicle' && (
          <Chronicle
            world={world}
            selection={selection}
            name={name}
            close={() => {
              celebrate([])
              close()
            }}
            discoveries={discoveries}
            update={setSelection}
            onForget={() => choose(sample('steady'))}
            watch={() => setModal('growth')}
            visit={(site) => {
              celebrate([])
              close()
              map.current?.visit(site)
            }}
          />
        )}
        {(modal === 'export' || modal === 'growth') && (
          <Export
            scene={scene}
            replay={modal === 'growth'}
            personal={personal}
            customize={customize}
            close={close}
            source={selection.source}
            owner={
              name + (example ? ' · Example' : selection.source === 'file' ? ' · Imported' : '')
            }
          />
        )}
      </div>
    </Appearance>
  )
}
