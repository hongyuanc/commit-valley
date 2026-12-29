import { parseFragment, type DefaultTreeAdapterTypes as HTML } from 'parse5'
import { calendar, validLogin, type Calendar, type Day } from '../src/data/calendar.ts'

const failure = {
  400: 'Enter a GitHub username with up to 39 letters, numbers or single hyphens.',
  404: 'No public profile found. Check the username and try again.',
  405: 'Use GET to look up a calendar.',
  422: 'Choose a completed calendar year from 2008 onward.',
  429: 'GitHub is limiting requests. Try a little later or explore an example.',
  502: 'GitHub did not return a complete calendar. Try again later or open an example.',
  503: 'The GitHub connection needs attention. Check the server token or use public mode.',
  504: 'GitHub took too long to respond. Please try again.',
}

export class LookupError extends Error {
  readonly status: keyof typeof failure
  constructor(status: keyof typeof failure) {
    super(failure[status])
    this.status = status
  }
}

/** Match accessible tooltip text to its day by ID. The table is grouped by weekday. */
export function readPublicCalendar(html: string): Day[] {
  const dates = new Map<string, string>()
  const counts = new Map<string, number>()
  function visit(node: HTML.Node) {
    if ('tagName' in node && (node.tagName === 'td' || node.tagName === 'tool-tip')) {
      const attr = (name: string) => node.attrs.find((a) => a.name === name)?.value
      const date = attr('data-date'),
        id = attr('id'),
        target = attr('for')
      if (date && id) dates.set(id, date)
      if (target && node.tagName === 'tool-tip') {
        const label = node.childNodes
          .map((n) => ('value' in n ? n.value : ''))
          .join('')
          .trim()
        const match = /^(No|\d[\d,]*)\s+contributions?\s+on\b/i.exec(label)
        if (match)
          counts.set(
            target,
            match[1].toLowerCase() === 'no' ? 0 : Number(match[1].replaceAll(',', '')),
          )
      }
    }
    if ('childNodes' in node) node.childNodes.forEach(visit)
  }
  visit(parseFragment(html))
  return Array.from(dates, ([id, date]) => ({ date, count: counts.get(id) ?? NaN }))
}

const query = `query ValleyCalendar($login: String!, $from: DateTime, $to: DateTime) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      contributionCalendar {
        weeks { contributionDays { date contributionCount } }
      }
    }
  }
}`

interface GraphResult {
  errors?: { type?: string }[]
  data?: {
    user: null | {
      contributionsCollection: {
        contributionCalendar: {
          weeks: { contributionDays: { date: string; contributionCount: number }[] }[]
        }
      }
    }
  }
}

function readGraphCalendar(result: GraphResult) {
  if (result.errors?.some((e) => e.type === 'RATE_LIMITED')) throw new LookupError(429)
  if (result.errors?.some((e) => e.type === 'NOT_FOUND')) throw new LookupError(404)
  if (result.errors?.length) throw new LookupError(502)
  if (result.data?.user === null) throw new LookupError(404)
  const weeks = result.data?.user?.contributionsCollection.contributionCalendar.weeks
  if (!weeks) throw new LookupError(502)
  return weeks.flatMap((week) =>
    week.contributionDays.map((day) => ({ date: day.date, count: day.contributionCount })),
  )
}

export async function fetchCalendar(
  login: string,
  token?: string,
  year?: number,
): Promise<Calendar> {
  if (!validLogin(login)) throw new LookupError(400)
  // On Dec 31 a full leap year includes Jan 1, just outside the rolling window.
  const today = new Date().toISOString().slice(0, 10)
  if (
    year !== undefined &&
    (!Number.isInteger(year) || year < 2008 || year > 9999 || year + '-12-31' > today)
  )
    throw new LookupError(422)
  const range = year ? { from: year + '-01-01', to: year + '-12-31' } : undefined
  const signal = AbortSignal.timeout(10_000)
  try {
    const headers = { 'User-Agent': 'Commit-Valley/0.1', 'Accept-Language': 'en-US' }
    const res = token
      ? await fetch('https://api.github.com/graphql', {
          headers: {
            ...headers,
            Authorization: 'Bearer ' + token,
            'Content-Type': 'application/json',
          },
          method: 'POST',
          body: JSON.stringify({
            query,
            variables: range
              ? { login, from: range.from + 'T00:00:00Z', to: range.to + 'T23:59:59Z' }
              : { login },
          }),
          signal,
          redirect: 'error',
        })
      : await fetch(
          'https://github.com/users/' +
            login +
            '/contributions' +
            (range ? '?' + new URLSearchParams(range) : ''),
          {
            headers,
            signal,
            redirect: 'error',
          },
        )
    if (res.status === 404) throw new LookupError(404)
    if (res.status === 401) throw new LookupError(503)
    if (res.status === 429 || res.status === 403) throw new LookupError(429)
    if (!res.ok) throw new LookupError(502)
    const days = token ? readGraphCalendar(await res.json()) : readPublicCalendar(await res.text())
    return calendar(login, days, year)
  } catch (error) {
    if (error instanceof LookupError) throw error
    if (signal.aborted || (error instanceof Error && error.name === 'TimeoutError'))
      throw new LookupError(504)
    // Do not serialize network errors, upstream bodies or request headers.
    throw new LookupError(502)
  }
}
