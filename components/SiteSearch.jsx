import { useRouter } from 'next/router'
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import siteMeta from '../public/site-meta.json'
import siteConfig from '../site.config'
import { single } from './useListingSearch'
import { GlobalToggle, useGlobalMode, useNetworkSearch, wake } from './GlobalSearch'

const SiteSearchContext = createContext(null)
const feedPath = siteConfig.feed?.path

// What narrows a listing besides its text
const FILTERS = ['facet', 'tag', 'media']

export function useSiteSearch() {
  return useContext(SiteSearchContext)
}

export function SiteSearchProvider({ children }) {
  const router = useRouter()
  const { pathname } = router
  const onFeed = pathname === feedPath
  const searchPath = onFeed ? pathname : siteMeta.browse
  const onListing = pathname === searchPath
  const urlText = onListing ? single(router.query.q) : ''
  const [draft, setDraft] = useState(null)
  const navbarInput = useRef(null)
  const timer = useRef(null)
  const revision = useRef(0)
  const navigation = useRef(null)
  const submitSearch = useRef(null)
  const text = draft ?? urlText
  // All-sites search applies to the Pages listing, not the Feed's own search
  const mode = useGlobalMode()
  const global = { ...mode, available: mode.available && !onFeed, on: mode.on && !onFeed }
  const label = onFeed ? 'Search feed' : global.on ? 'Search all sites' : 'Search site'
  // Asked from here, so other sites are on their way before the listing opens
  const network = useNetworkSearch(text.trim(), global.on)
  const filtered = !!text || (onListing && FILTERS.some(key => single(router.query[key])))

  useEffect(() => {
    const pending = navigation.current
    navigation.current = null
    if (pending && pathname === pending.path && urlText === pending.text) return
    clearTimeout(timer.current)
    revision.current += 1
    setDraft(null)
  }, [router.asPath, pathname, urlText])

  useEffect(() => () => clearTimeout(timer.current), [])

  async function update(changes, { replace = false, source } = {}) {
    clearTimeout(timer.current)
    const current = ++revision.current
    const query = { ...(onListing ? router.query : {}), q: text, ...changes }
    if (!query.q?.trim()) delete query.q
    for (const key of Object.keys(query)) if (query[key] === '') delete query[key]
    if ('q' in changes) setDraft(query.q || '')
    const pending = { path: searchPath, text: query.q || '' }
    navigation.current = pending
    const moveFocus = !onListing && document.activeElement === source
    // A card's address (`#/...`) goes with the cards view, which a search closes
    const hash = onListing && !location.hash.startsWith('#/') ? location.hash : ''

    let navigated
    try {
      navigated = await router[replace && urlText ? 'replace' : 'push'](
        { pathname: searchPath, query, hash },
        undefined,
        { shallow: onListing, scroll: !onListing },
      )
      if (navigated && moveFocus &&
          (document.activeElement === source || document.activeElement === document.body)) {
        navbarInput.current?.focus({ preventScroll: true })
      }
    } finally {
      if (!navigated && navigation.current === pending) navigation.current = null
      if (current === revision.current) setDraft(null)
    }
  }
  submitSearch.current = update

  function changeText(value, { composing, ...field } = {}) {
    clearTimeout(timer.current)
    revision.current += 1
    setDraft(value)
    if (composing || (!onListing && !value.trim())) return
    timer.current = setTimeout(() => {
      submitSearch.current({ q: value }, { replace: true, ...field })
    }, 250)
  }

  /** Empty the box and, on a listing, drop its filters. */
  function clear() {
    if (onListing) update({ q: '', ...Object.fromEntries(FILTERS.map(key => [key, ''])) })
    else changeText('')
  }

  return <SiteSearchContext.Provider value={{
    basePath: router.basePath, query: router.query, searchPath, onListing, label, text, changeText, update, navbarInput,
    global, network, filtered, clear,
  }}>
    {children}
  </SiteSearchContext.Provider>
}

export default function NavbarSearch({ className = '' }) {
  const { basePath, searchPath, onListing, label, text, changeText, update, navbarInput, global, filtered, clear } = useSiteSearch()
  const inNavbar = !!className
  const menuInput = useRef(null)
  const input = inNavbar ? navbarInput : menuInput
  const composition = useRef(false)

  useEffect(() => {
    if (!inNavbar) return
    function shortcut(event) {
      const { key, ctrlKey, metaKey, altKey, target } = event
      const slash = key === '/' && !ctrlKey && !metaKey && !altKey
      const find = key.toLowerCase() === 'k' && (ctrlKey || metaKey)
      if (event.defaultPrevented || (!slash && !find) || target.isContentEditable ||
          target.closest?.('input, textarea, select, button')) return
      if (!input.current?.getClientRects().length) return
      event.preventDefault()
      input.current.focus({ preventScroll: true })
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [inNavbar, input])

  if (onListing && !inNavbar) return null

  const classes = ['nextra-search', className, onListing && 'navbar-search-on-results',
    global.available && 'search-has-global'].filter(Boolean).join(' ')
  return <form role="search" className={classes}
    action={basePath + (searchPath === '/' ? '/' : searchPath + '/')}
    onSubmit={event => {
      event.preventDefault()
      if (!composition.current) update({ q: text }, { replace: onListing && !!text, source: input.current })
    }}>
    <input ref={input} type="search" name="q" aria-label={label} placeholder={label}
      spellCheck={false} value={text} onFocus={() => { if (global.on) wake() }}
      onCompositionStart={() => { composition.current = true }}
      onCompositionEnd={event => {
        composition.current = false
        changeText(event.currentTarget.value, { source: input.current })
      }}
      onChange={event => changeText(event.target.value, {
        source: input.current, composing: composition.current,
      })} />
    {filtered && <button type="button" className="mnd-tool search-clear" aria-label="Clear search and filters"
      title="Clear" onClick={() => { clear(); input.current?.focus({ preventScroll: true }) }}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
    </button>}
    {global.available && <GlobalToggle global={global} />}
  </form>
}
