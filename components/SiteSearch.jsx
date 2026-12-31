/**
 * The search box, one for the whole site. Its words and labels are the address's on the Pages
 * listing, which narrows as they change; anywhere else they are a draft, answered in a panel under
 * the box (`SearchPanel`) without leaving the page, until Enter takes them to the Pages listing.
 */
import { useRouter } from 'next/router'
import { createContext, useContext, useEffect, useId, useMemo, useRef, useState } from 'react'
import siteMeta from '../public/site-meta.json'
import { single, usePageSearchIndex } from './useListingSearch'
import { GlobalToggle, useGlobalMode, useNetworkSearch, useTagSites, wake } from './GlobalSearch'
import { chip_look } from './colormap'
import { label_group, query_labels, read_text } from './labels'
import SearchPanel from './SearchPanel'
import useAppFinds from './useAppFinds'

const SiteSearchContext = createContext(null)

// How long typing rests before a listing's address follows it
const PAUSE = 250

const sign = (text, labels) => JSON.stringify([text, ...labels.map(l => l.key)])

export function useSiteSearch() {
  return useContext(SiteSearchContext)
}

export function SiteSearchProvider({ children }) {
  const router = useRouter()
  const { pathname, query, basePath } = router
  const searchPath = siteMeta.browse
  const onListing = pathname === searchPath
  const told = useMemo(() => onListing ? { text: single(query.q), labels: query_labels(query) } : { text: '', labels: [] },
    [onListing, router.asPath, router.isReady])
  const urlSign = sign(told.text, told.labels)
  // What the box holds while the address does not have it (yet)
  const [draft, setDraft] = useState(null)
  const { text, labels } = draft ?? told
  const navbarInput = useRef(null)
  const timer = useRef(null)
  const revision = useRef(0)
  const navigation = useRef(null)
  const latest = useRef(null)

  const [wanted, setWanted] = useState(false)
  const { term } = read_text(text)
  const content = usePageSearchIndex(basePath, wanted || !!term)

  // Asked from here, so other sites are on their way before the listing opens
  const global = useGlobalMode()
  const network = useNetworkSearch(term, global.on, onListing || labels.length > 0)
  const tags = useTagSites(global.on)
  // On an app's page, what the app holds is searched too, and answered first
  const app = useAppFinds(pathname, term)
  const label = global.on ? 'Search all sites' : 'Search site'
  const filtered = !!text || !!labels.length

  useEffect(() => {
    const pending = navigation.current
    navigation.current = null
    if (pending && pathname === pending.path && urlSign === pending.sign) return
    clearTimeout(timer.current)
    revision.current += 1
    setDraft(null)
  }, [router.asPath, pathname, urlSign])

  useEffect(() => () => clearTimeout(timer.current), [])

  /** Take the box's words and labels, or `changes` to them, to the listing's address, with whatever else
   *  is in `changes`. */
  async function update(changes = {}, { replace = false } = {}) {
    clearTimeout(timer.current)
    const current = ++revision.current
    const { q = text, labels: held = labels, ...others } = changes
    const words = q.trim() ? q : ''
    const next = { ...(onListing ? query : {}), ...others, q: words, facet: '', tag: held.map(l => l.key) }
    for (const key of Object.keys(next)) if (!next[key]?.length) delete next[key]
    setDraft({ text: words, labels: held })
    const pending = { path: searchPath, sign: sign(words, held) }
    navigation.current = pending
    const moveFocus = !onListing && document.activeElement?.closest?.('.nextra-search')

    let navigated
    try {
      navigated = await router[replace ? 'replace' : 'push'](
        { pathname: searchPath, query: next, hash: onListing ? location.hash : '' },
        undefined,
        { shallow: onListing, scroll: !onListing },
      )
      if (navigated && moveFocus) navbarInput.current?.focus({ preventScroll: true })
    } finally {
      if (!navigated && navigation.current === pending) navigation.current = null
      if (current === revision.current) setDraft(null)
    }
  }
  latest.current = update

  /** Hold what the box says now; a listing follows, at once or when typing rests. */
  function change(next, { now, composing } = {}) {
    clearTimeout(timer.current)
    revision.current += 1
    const held = { text, labels, ...next }
    setDraft(held)
    // A label still being named searches nothing yet
    if (!onListing || composing || read_text(held.text).naming !== undefined) return
    const go = () => latest.current({ q: held.text, labels: held.labels }, { replace: !now && !!told.text })
    if (now) go()
    else timer.current = setTimeout(go, PAUSE)
  }

  /** Hold a label, or let go of one held. `rest` is what stays typed. */
  function toggle(picked, rest = text) {
    const without = labels.filter(l => l.key !== picked.key)
    change({ text: rest, labels: without.length < labels.length ? without : [...labels, picked] }, { now: true })
  }

  /** Empty the box and, on a listing, drop its filters. */
  function clear() {
    if (onListing) update({ q: '', labels: [], section: '', site: '', media: '' })
    else change({ text: '', labels: [] })
  }

  return <SiteSearchContext.Provider value={{
    basePath, searchPath, onListing, label, text, term, labels, content, change, toggle, update,
    clear, navbarInput, global, network, app, filtered, tags, want: () => { setWanted(true); tags.ask() },
  }}>
    {children}
  </SiteSearchContext.Provider>
}


function Token({ held, onRemove }) {
  const look = chip_look(held.facet, held.term)
  return <button type="button" className={`mnd-chip chip chip-${label_group(held.facet)}${look.className}`}
    style={look.style} aria-label={`Remove ${held.term}`} title={`Remove ${held.term}`}
    onMouseDown={event => event.preventDefault()} onClick={onRemove}>
    {held.term}<span aria-hidden="true">×</span>
  </button>
}


export default function NavbarSearch({ className = '' }) {
  const search = useSiteSearch()
  const { basePath, searchPath, onListing, label, text, labels, change, toggle, update, navbarInput, global, filtered, clear, want } = search
  const inNavbar = !!className
  const menuInput = useRef(null)
  const input = inNavbar ? navbarInput : menuInput
  const tokens = useRef(null)
  const composition = useRef(false)
  const [open, setOpen] = useState(false)
  const panel = useRef(null)
  const id = useId()

  useEffect(() => {
    if (!inNavbar) return
    function shortcut(event) {
      const { key, ctrlKey, metaKey, altKey, target } = event
      const slash = key === '/' && !ctrlKey && !metaKey && !altKey
      const find = key.toLowerCase() === 'k' && (ctrlKey || metaKey)
      if (event.defaultPrevented || (!slash && !find) || target.isContentEditable ||
          target.closest?.('input, textarea, select, button, dialog')) return
      if (!input.current?.getClientRects().length) return
      event.preventDefault()
      input.current.focus({ preventScroll: true })
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [inNavbar, input])

  // The label just added is the one in sight
  useEffect(() => { if (tokens.current) tokens.current.scrollLeft = tokens.current.scrollWidth }, [labels.length])

  if (onListing && !inNavbar) return null

  function submit(event) {
    event.preventDefault()
    if (composition.current || panel.current?.enter()) return
    // `#` with nothing to name is not a search
    if (read_text(text).naming !== undefined) return
    setOpen(false)
    update({}, { replace: onListing })
  }

  function keys(event) {
    if (composition.current || event.nativeEvent.isComposing) return
    const { key } = event
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault()
      if (open) panel.current?.move(key === 'ArrowDown' ? 1 : -1)
      else setOpen(true)
    } else if (key === 'Escape' && open && panel.current) {
      event.preventDefault()
      setOpen(false)
    } else if (key === 'Backspace' && labels.length && !event.currentTarget.selectionEnd) {
      event.preventDefault()
      toggle(labels.at(-1))
    }
  }

  const refocus = () => input.current?.focus({ preventScroll: true })
  const classes = ['nextra-search', className, onListing && 'navbar-search-on-results'].filter(Boolean).join(' ')
  return <form role="search" className={classes} action={basePath + (searchPath === '/' ? '/' : searchPath + '/')} onSubmit={submit}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false) }}>
    <div className="search-box" onMouseDown={event => {
      if (event.target === event.currentTarget) { event.preventDefault(); refocus() }
    }}>
      {labels.length > 0 && <span className="search-tokens" ref={tokens}>
        {labels.map(l => <Token key={l.key} held={l} onRemove={() => { toggle(l); refocus() }} />)}
      </span>}
      <input ref={input} type="search" name="q" aria-label={label} placeholder={labels.length ? '' : label}
        role="combobox" aria-expanded={open} aria-controls={open ? id : undefined} aria-autocomplete="list" aria-haspopup="listbox"
        spellCheck={false} autoComplete="off" autoCapitalize="off" value={text} onKeyDown={keys}
        onFocus={() => { want(); setOpen(true); if (global.on) wake() }} onMouseDown={() => setOpen(true)}
        onCompositionStart={() => { composition.current = true }}
        onCompositionEnd={event => {
          composition.current = false
          change({ text: event.currentTarget.value })
        }}
        onChange={event => {
          setOpen(true)
          // Results take the place of the globe's explanation
          if (global.told) global.dismiss()
          change({ text: event.target.value }, { composing: composition.current })
        }} />
      {filtered && <button type="button" className="mnd-tool search-clear" aria-label="Clear search and filters"
        title="Clear" onMouseDown={event => event.preventDefault()} onClick={() => { clear(); refocus() }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>}
      {global.available && <GlobalToggle global={global} />}
    </div>
    {open && !global.told && <SearchPanel ref={panel} id={id} input={input} onDone={() => setOpen(false)} onAll={() => { setOpen(false); update() }} />}
  </form>
}
