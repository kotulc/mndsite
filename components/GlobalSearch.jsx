/**
 * Global search (docs/advanced/specifications/global-search.md). With `search.global` set, readers can
 * search other sites from the search bar through that service: a toggle in the bar, and the
 * service's results after this site's in the Pages listing. The mode is remembered in the
 * browser. The service is asked in the background: this site's results never wait for it, and
 * stand alone when it fails or finds nothing. A network on a file host has no service but one file with every page
 * in it (`all: true`), which is read once and searched here.
 */
import { useEffect, useState } from 'react'
import siteConfig from '../site.config'
import { chips_of, found, matched } from './pageSearch'
import { labelled } from './labels'


const SERVICE = siteConfig.search?.global || ''
// `/api/search` is the index serving this site
const HERE = SERVICE.startsWith('/')
const HOST = HERE ? 'this network' : SERVICE && new URL(SERVICE).host
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''

// This site's addresses, whose results its own search already lists
const OWN = siteConfig.rss?.site_url

// The remembered mode, the typing pause before asking, how long before the service is noted slow,
// how long the toggle's explanation stays, and how many results are asked for
const STORE = 'mndsite-search-global'
const PAUSE = 300
const LATE = 3000
const TOLD = 8000
const LIMIT = 20

// The visit's answers by text, and whether the service has been woken
const answers = new Map()
let woken = false
// Every page of the network, where it came as one file
let everything


function address(term) {
  /** The service's address for a search. */
  const url = new URL(SERVICE, location.origin)
  url.searchParams.set('q', term)
  url.searchParams.set('limit', LIMIT)
  return url
}


export function elsewhere(result) {
  /** Is a result another site's? */
  const own = [OWN, `${location.origin}${BASE}/`].filter(Boolean)
  // An index serves its sites under one address, the home site's: they are told apart by name
  if (HERE) return !own.includes(result.site.url)
  // A host's front page has other sites in its folders, which are not its own
  return !own.some(site => result.url.startsWith(site) && !(result.site.url.startsWith(site) && result.site.url.length > site.length))
}


function valid(result) {
  /** A result with the fields the contract requires, linking only to web pages. */
  const web = value => typeof value === 'string' && /^https?:\/\//i.test(value)
  return web(result?.url) && typeof result.title === 'string' &&
    web(result.site?.url) && typeof result.site.title === 'string'
}


export function search_all(pages, term) {
  /** The network's pages that answer `term`, best first, each told by the text round it. */
  if (!term) return pages
  const rows = pages.map(result => {
    const chips = chips_of(result.tags)
    const said = typeof result.summary === 'string' ? result.summary : ''
    return { result, name: result.title, url: result.url, page: { desc: said }, ...labelled(chips),
      searchable: [result.title, result.url, said, ...chips.map(chip => chip.term)].filter(Boolean).join(' ') }
  })
  const content = Object.fromEntries(pages.map(({ url, text }) => [url, typeof text === 'string' ? text : '']))
  return found(rows, { term, content, ranked: true }).slice(0, LIMIT)
    .map(row => ({ ...row.result, summary: matched(row, term, content[row.url]).said ?? '' }))
}


export function useGlobalMode() {
  /** Whether search covers all sites, as the reader last chose; `told` while the toggle explains
   *  itself after the reader turned it on. */
  const [on, setOn] = useState(true)
  const [told, setTold] = useState(false)

  // Read after mounting, so the server's markup and the first render agree
  useEffect(() => {
    try { const kept = localStorage.getItem(STORE); if (kept) setOn(kept === '1') } catch { /* storage blocked: as it was */ }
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


// An index also lists its sites' pages, and tells which have a tag, beside where it answers searches
const beside = name => /\/api\/search$/.test(SERVICE) ? SERVICE.replace(/search$/, name) : ''
const TAGS = beside('tags')
const PAGES = beside('pages')
let asked
let told_of = new Map()


export function useTagSites(on) {
  /** Which pages of other sites have a tag, while search covers them: `ask` reads it once a visit, and `of(term)` gives
   *  `[{ title, count, pages }]`, a site each. Nothing typed is sent. */
  const [got, setGot] = useState(told_of)
  const ask = () => {
    if (!on || !TAGS) return
    asked ??= fetch(new URL(TAGS, location.origin), { credentials: 'same-origin' }).then(answer => answer.ok ? answer.json() : null)
      .then(body => {
        const site = s => typeof s?.title === 'string' && typeof s.url === 'string' && Array.isArray(s.pages) && elsewhere({ url: s.url, site: s })
        if (Array.isArray(body?.tags)) told_of = new Map(body.tags.filter(t => typeof t?.name === 'string' && Array.isArray(t.sites)).map(t => [t.name, t.sites.filter(site)]))
      }).catch(() => { /* this site's own are told alone */ })
    asked.then(() => setGot(told_of))
  }
  return { ask, of: term => on ? got.get(term.toLowerCase()) ?? [] : [] }
}


export function useNetworkSearch(term, on, listed) {
  /** Other sites' answer for `term` while `on`, or with no term every page of theirs where they are `listed`: their
   *  `results`, a search's last ones staying while the next are `waiting`; `late` once the service is slow, `failed` when
   *  it cannot answer. `covers` is whether they are searched at all. */
  const [state, setState] = useState({})
  const covers = on && !!(term || (listed && PAGES))

  useEffect(() => {
    if (!covers) { setState({}); return }
    const whole = !term
    if (everything && !answers.has(term)) answers.set(term, search_all(everything, term))
    if (answers.has(term)) { setState({ whole, results: answers.get(term) }); return }
    const stop = new AbortController()
    let late
    setState(now => ({ whole, results: now.whole === whole ? now.results : undefined, waiting: true }))
    const ask = setTimeout(() => {
      late = setTimeout(() => setState(now => ({ ...now, late: true })), LATE)
      fetch(whole ? new URL(PAGES, location.origin) : address(term), { credentials: 'same-origin', signal: stop.signal })
        .then(response => response.ok ? response.json() : Promise.reject(new Error(response.status)))
        .then(body => {
          if (body?.version !== 1 || !Array.isArray(body.results)) throw new Error('version')
          if (stop.signal.aborted) return
          const results = body.results.filter(valid).filter(elsewhere)
          if (body.all) everything = results
          answers.set(term, body.all ? search_all(results, term) : results)
          setState({ whole, results: answers.get(term) })
        })
        .catch(() => { if (!stop.signal.aborted) setState({ whole, failed: true }) })
        .finally(() => clearTimeout(late))
    }, whole ? 0 : PAUSE)
    return () => {
      stop.abort()
      clearTimeout(ask)
      clearTimeout(late)
    }
  }, [term, covers])

  // Until the effect has run, what is held answers something else
  return !covers ? {} : { ...(state.whole === !term ? state : { waiting: true }), covers }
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
      {everything ? 'Searching all sites.' : `Searching all sites: what you type is sent to ${HOST}.`} Click the globe for this site only.
    </span>}
  </>
}
