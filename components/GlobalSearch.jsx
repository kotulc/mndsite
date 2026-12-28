/**
 * Global search (docs/specifications/global-search.md). With `search.global` set, readers can
 * search other sites from the search bar through that service: a toggle in the bar, and the
 * service's results above this site's in the Pages listing. The mode is remembered in the
 * browser. The service is asked in the background: this site's results never wait for it, and
 * stand alone when it fails or finds nothing.
 */
import { useEffect, useState } from 'react'
import siteConfig from '../site.config'
import { highlight } from './searchExcerpt'


const SERVICE = siteConfig.search?.global || ''
// `/api/search` is the index serving this site
const HERE = SERVICE.startsWith('/')
const HOST = HERE ? 'this network' : SERVICE && new URL(SERVICE).host
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''

// This site's addresses, whose results its own search already lists
const OWN = siteConfig.rss?.site_url

// The remembered mode, the typing pause before asking, how long before the service is noted slow,
// how long the toggle's explanation stays, how many results are asked for, and shown at first
const STORE = 'mndsite-search-global'
const PAUSE = 300
const LATE = 3000
const TOLD = 8000
const LIMIT = 20
const BRIEF = 5

// The visit's answers by text, and whether the service has been woken
const answers = new Map()
let woken = false


function address(term) {
  /** The service's address for a search. */
  const url = new URL(SERVICE, location.origin)
  url.searchParams.set('q', term)
  url.searchParams.set('limit', LIMIT)
  return url
}


function elsewhere(result) {
  /** Is a result another site's? */
  const own = [OWN, `${location.origin}${BASE}/`].filter(Boolean)
  // An index serves its sites under one address, the home site's: they are told apart by name
  if (HERE) return !own.includes(result.site.url)
  return !own.some(site => result.url.startsWith(site))
}


function valid(result) {
  /** A result with the fields the contract requires, linking only to web pages. */
  const web = value => typeof value === 'string' && /^https?:\/\//i.test(value)
  return web(result?.url) && typeof result.title === 'string' &&
    web(result.site?.url) && typeof result.site.title === 'string'
}


export function useGlobalMode() {
  /** Whether search covers all sites, as the reader last chose; `told` while the toggle explains
   *  itself after the reader turned it on. */
  const [on, setOn] = useState(false)
  const [told, setTold] = useState(false)

  // Read after mounting, so the server's markup and the first render agree
  useEffect(() => {
    try { setOn(localStorage.getItem(STORE) === '1') } catch { /* storage blocked: local */ }
  }, [])

  const set = (value, { tell = false } = {}) => {
    setOn(value)
    setTold(tell && value)
    try { localStorage.setItem(STORE, value ? '1' : '0') } catch { /* not remembered */ }
  }
  return { available: !!SERVICE, on: !!SERVICE && on, told, set, dismiss: () => setTold(false) }
}


export function wake() {
  /** Start the service ahead of the first search, once a visit: an empty search, which sends no
   *  text and finds nothing. */
  if (woken) return
  woken = true
  fetch(address(''), { credentials: 'same-origin' }).catch(() => { /* the search itself tells */ })
}


export function useNetworkSearch(term, on) {
  /** Other sites' answer for `term` while `on`: their `results`, the last ones staying while the
   *  next are `waiting`; `late` once the service is slow, `failed` when it cannot answer. */
  const [state, setState] = useState({})

  useEffect(() => {
    if (!on || !term) { setState({}); return }
    if (answers.has(term)) { setState({ results: answers.get(term) }); return }
    const stop = new AbortController()
    let late
    setState(now => ({ results: now.results, waiting: true }))
    const ask = setTimeout(() => {
      late = setTimeout(() => setState(now => ({ ...now, late: true })), LATE)
      fetch(address(term), { credentials: 'same-origin', signal: stop.signal })
        .then(response => response.ok ? response.json() : Promise.reject(new Error(response.status)))
        .then(body => {
          if (body?.version !== 1 || !Array.isArray(body.results)) throw new Error('version')
          if (stop.signal.aborted) return
          answers.set(term, body.results.filter(valid).filter(elsewhere))
          setState({ results: answers.get(term) })
        })
        .catch(() => { if (!stop.signal.aborted) setState({ failed: true }) })
        .finally(() => clearTimeout(late))
    }, PAUSE)
    return () => {
      stop.abort()
      clearTimeout(ask)
      clearTimeout(late)
    }
  }, [term, on])

  return on && term ? state : {}
}


export function GlobalToggle({ global }) {
  /** The search bar's all-sites toggle, lit while on; turned on, it says what it does for a
   *  moment. */
  const { on, told, set, dismiss } = global
  useEffect(() => {
    if (!told) return
    const timer = setTimeout(dismiss, TOLD)
    return () => clearTimeout(timer)
  }, [told])

  return <>
    <button type="button" className={`mnd-tool search-global${told ? ' search-global-told' : ''}`}
      aria-pressed={on} aria-label="Search all sites"
      title={on ? `Searching all sites through ${HOST}` : 'Search all sites'}
      onClick={() => { set(!on, { tell: true }); if (!on) wake() }}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.75" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
      </svg>
    </button>
    {told && <span role="status" className="search-global-tip">
      Searching all sites: what you type is sent to {HOST}. Click the globe for this site only.
    </span>}
  </>
}


export function GlobalResults({ results, highlights }) {
  /** Other sites' results, in the service's order: the first few, so this site's stay in reach
   *  under them, and the rest when asked. */
  const [all, setAll] = useState(false)
  const mark = value => highlight(value, highlights)
  return <><ul className="browse-results">
    {(all ? results : results.slice(0, BRIEF)).map(result => {
      const tags = (Array.isArray(result.tags) ? result.tags : []).filter(tag => typeof tag === 'string')
      return <li key={result.url} className="browse-result">
        <a href={result.url}>{mark(result.title)}</a>
        <p className="search-source">{result.site.title}{typeof result.date === 'string' && ` · ${result.date}`}</p>
        {typeof result.summary === 'string' && <p>{mark(result.summary)}</p>}
        {tags.length > 0 && <p className="search-source">{tags.join(' · ')}</p>}
      </li>
    })}
  </ul>
  {!all && results.length > BRIEF && <button type="button" className="search-more"
    onClick={() => setAll(true)}>Show all {results.length} from other sites</button>}</>
}
