import { calendar, type Calendar } from './calendar'
import { remember, restore, serialize, type RecordBook } from './history'
import { exampleHistory, fixture, type Example } from './examples'

export type WorldSelection =
  | { source: 'example'; example: Example; data: RecordBook }
  | { source: 'github' | 'saved' | 'file'; example: null; data: RecordBook }

export const provenance = {
  example: 'Example world',
  github: 'GitHub world',
  saved: 'Saved world',
  file: 'Imported world',
}

export function sample(id: Example): WorldSelection {
  const year = fixture(id)
  return {
    source: 'example',
    example: id,
    data: { ...year, history: exampleHistory(id, year.days) },
  }
}

const prefix = 'commit-valley/chronicle/1/'
const memory = new Map<string, RecordBook>()

export function stored(login: string) {
  const cached = memory.get(login)
  if (cached) return cached
  try {
    const text = localStorage.getItem(prefix + login)
    if (text) {
      const book = restore(text)
      if (book.login === login) return book
    }
  } catch {
    /* A damaged entry or blocked local storage should not block a lookup. */
  }
  return undefined
}

export function savedHandles() {
  const names = new Set<string>(memory.keys())
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith(prefix)) names.add(key.slice(prefix.length))
    }
  } catch {
    /* This tab can still keep its own records. */
  }
  return [...names].sort()
}

export function keep(book: RecordBook) {
  try {
    localStorage.setItem(prefix + book.login, serialize(book))
    memory.delete(book.login)
    return true
  } catch {
    memory.set(book.login, book)
    return false
  }
}

export function temporary(login: string) {
  return memory.has(login)
}
export function forget(login: string) {
  const wasTemporary = memory.delete(login)
  try {
    localStorage.removeItem(prefix + login)
  } catch {
    return wasTemporary
  }
  return true
}

/** A delayed response in another tab must not turn back a newer season. */
export function fromGitHub(snapshot: Calendar, last = stored(snapshot.login)): RecordBook {
  const { login, days } = snapshot
  if (!last || last.login !== login) return { login, days, history: days }
  return {
    ...last,
    login,
    days: last.days.at(-1)!.date > days.at(-1)!.date ? last.days : days,
    history: remember(last.history, days),
  }
}

export async function retrieve(login: string, signal: AbortSignal, year?: number) {
  const query = new URLSearchParams({ username: login })
  if (year) query.set('year', String(year))
  const response = await fetch('/api/calendar?' + query, { signal }).catch(() => {
    throw new Error('Could not reach GitHub. Check your connection or try a saved world.')
  })
  const body = await response.json().catch(() => {
    throw new Error('GitHub returned an unreadable calendar. Please try again.')
  })
  signal.throwIfAborted()
  if (!response.ok) throw new Error(body.error ?? 'GitHub is unavailable. Try again later.')
  if (body.login?.toLowerCase() !== login.toLowerCase())
    throw new Error('The calendar did not match this username.')
  return calendar(body.login, body.days, year)
}

// Read only a requested year. Another tab may have added dates or
// customized a different island while the request was in flight.
export async function addYear(book: RecordBook, year: number, signal: AbortSignal) {
  const older = await retrieve(book.login, signal, year)
  signal.throwIfAborted()
  const latest = fromGitHub(book)
  return {
    ...book,
    ...latest,
    view: book.view,
    history: remember(remember(latest.history, book.history), older.days),
  }
}
