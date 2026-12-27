/**
 * Cards view: the Browse Pages button, which shows the site as a deck of cards (`components/cards/`,
 * from the `public/cards.json` ingest writes). The deck takes the site's colours and font, fills
 * the article column in place of the page, and opens at the overview with the page picked. The
 * address (and with it the sidebar) follows the card opened, while the page loaded stays; loaded
 * with a card's address, a page opens there. The button again, or any link out of the deck, leaves
 * it; once opened, Esc (or Backspace) on a page opens it again, at the card read (else the page's).
 * The Pages listing's List and Cards switch between it and the deck.
 * Consumer components a page uses (`components/custom/`) are drawn in its cards as on the page.
 */
import { createElement, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Link from 'next/link'
import Router from 'next/router'
import siteConfig from '../site.config'
import siteMeta from '../public/site-meta.json'
import { label_colour } from './colormap'
import { browseFilter, group_chips, header_field_keys } from './facets'


const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''

// An address in the deck's text, from the site's root, which the base path goes before
const ROOTED = /((?:href|src)=\\")\/(?!\/)/g

// A consumer component's place in a card's text: its file and its props (`scripts/cards.mjs`)
const MDX = /<span data-mdx="([\w-]+)" data-props="([^"]*)"><\/span>/g

// Set once the cards are opened, for the visit (the tab's session)
const USED = 'mndsite-cards-used'


let loaded = null

function load() {
  /** The deck's script and the site's deck, loaded once, its addresses under the base path and
   *  its consumer components drawn. */
  loaded ??= Promise.all([
    import('./cards/deck'),
    fetch(`${BASE}/cards.json`).then(r => r.ok ? r.text() : Promise.reject(new Error(r.statusText))).then(text => {
      const deck = JSON.parse(text.replace(ROOTED, `$1${BASE}/`))
      deck.hrefs = Object.fromEntries(Object.entries(deck.hrefs).map(([url, href]) => [url, BASE + href]))
      return draw(deck)
    }),
  ]).catch(error => {
    loaded = null
    throw error
  })
  return loaded
}


async function draw(deck) {
  /** The deck with its cards' consumer components drawn as static markup, as the page draws
   *  them; one that does not load is left out. */
  if (!deck.components?.length) return deck
  // Scripts alone: the folder may hold fonts, licences or notes, which webpack cannot read
  const load = name => import(/* webpackInclude: /\.[jt]sx?$/ */ `./custom/${name}`).catch(() => null)
  const [{ renderToStaticMarkup }, ...modules] = await Promise.all([import('react-dom/server'),
    ...deck.components.map(load)])
  const drawn = Object.fromEntries(deck.components.map((name, i) => [name, modules[i]?.default]))
  const markup = (_, name, props) => {
    const values = JSON.parse(props.replace(/&#(\d+);/g, (__, n) => String.fromCharCode(n)))
    return drawn[name] ? renderToStaticMarkup(createElement(drawn[name], values)) : ''
  }
  // A card's one line is its meaning's words, so it keeps step with what the meaning now says
  const words = html => html.replace(/<[^>]+>/g, '').trim()
  for (const card of Object.values(deck.cards)) {
    const said = words(card.summary)
    card.summary = card.summary.replace(MDX, markup)
    card.body = card.body.replace(MDX, markup)
    if (card.face === said) card.face = words(card.summary)
  }
  return deck
}


function opened() {
  /** Were the cards opened this visit? */
  try { return sessionStorage.getItem(USED) === '1' } catch { return false }
}


function address(id, hrefs) {
  /** The address a card is shown at: its page's, else its folder's (the site's for the root). */
  const [url] = id.split('#')
  return hrefs[url] ? unbased(hrefs[url]) : url === '/' ? '/' : `${url}/`
}


function label({ key, term }) {
  /** A page's label as its header shows it: worded and coloured as the site's chips, leading to Browse. */
  const [chip] = group_chips({ [key]: [term] }, header_field_keys(siteConfig.display.header))
  if (!chip) return null
  const filter = browseFilter(chip.group, chip.term, chip.facet)
  const href = filter && siteMeta.browse ? `${BASE}${siteMeta.browse}?${new URLSearchParams(filter)}` : undefined
  return { text: chip.term, href, cls: `chip-${key}`, colour: label_colour(chip.facet, chip.term) }
}


function show(path) {
  /** Show `path` in the address bar and sidebar, keeping the page loaded. */
  if (Router.asPath.split('#')[0] === path.split('#')[0]) return Promise.resolve()
  return Router.replace({ pathname: Router.pathname, query: Router.query }, path, { shallow: true, scroll: false })
}


function unbased(path) {
  /** A path without the base path. */
  return BASE && `${path}/`.startsWith(`${BASE}/`) ? path.slice(BASE.length) || '/' : path
}


function bare(path) {
  /** A path without the base path, query, hash or trailing slash. */
  const at = path.split(/[?#]/)[0]
  return unbased(at).replace(/\/$/, '') || '/'
}


function query(path) {
  /** A path's query. */
  return path.split('#')[0].split('?')[1] ?? ''
}


export default function CardsView({ children, ...props }) {
  const [on, setOn] = useState(false)
  const start = useRef(null)
  const back = useRef(null)
  const read = useRef(null)

  /** Leave the cards for `to` (the page they were opened on, by default). Its own address is put
   *  back first, or the router takes a link to the address shown for a change of hash. */
  const leave = async (to = back.current) => {
    const own = back.current
    await show(own)
    flushSync(() => setOn(false))
    const hash = to.includes('#') ? to.slice(to.indexOf('#')) : ''
    if (bare(to) !== bare(own) || query(to) !== query(own)) return Router.push(to)
    history.replaceState(history.state, '', `${BASE}${own}${hash}`)
    requestAnimationFrame(() => {
      const mark = hash && document.getElementById(decodeURIComponent(hash.slice(1)))
      if (mark) mark.scrollIntoView()
    })
  }

  /** Open the cards at card `id`. */
  const open = id => {
    try { sessionStorage.setItem(USED, '1') } catch { /* storage blocked: Esc stays the page's */ }
    start.current = id
    back.current = Router.asPath.split('#')[0]
    setOn(true)
  }

  // A page loaded with a card's address opens there; a page going, by whatever way, closes the
  // cards; going back to an address that was a card's loads the page it names
  useEffect(() => {
    const arrive = () => {
      const hash = decodeURIComponent(location.hash.slice(1))
      if (hash.startsWith('/')) open(hash)
    }
    const arrived = (_, { shallow }) => { if (!shallow) arrive() }
    arrive()
    // A search is the listing's, which it may open over without leaving the page loaded
    const close = (url, { shallow }) => { if (!shallow || /[?&]q=/.test(url)) setOn(false) }
    // A link to a card (the listing's Cards), where the deck is not already following the address
    const turned = () => { if (!document.documentElement.classList.contains('cards-open')) arrive() }
    Router.events.on('routeChangeStart', close)
    Router.events.on('routeChangeComplete', arrived)
    Router.events.on('hashChangeComplete', turned)
    Router.beforePopState(({ url, as }) => {
      if (bare(url) === bare(as)) return true
      Router.replace(bare(as))
      return false
    })
    return () => {
      Router.events.off('routeChangeStart', close)
      Router.events.off('routeChangeComplete', arrived)
      Router.events.off('hashChangeComplete', turned)
      Router.beforePopState(() => true)
    }
  }, [])

  // On: the page hidden, the deck in the article column; links out of the deck leave it
  useEffect(() => {
    if (!on) return
    const article = document.querySelector('article.nextra-content')
    const missing = () => { setOn(false); Router.push(siteMeta.browse) }
    if (!article) { missing(); return }
    const view = Object.assign(document.createElement('div'), { className: 'cards-view' })
    const stop = new AbortController()
    const { signal } = stop
    const top = scrollY
    article.append(view)
    document.documentElement.classList.add('cards-open')
    scrollTo(0, 0)
    load().then(([{ mount }, deck]) => {
      if (signal.aborted) return
      const focused = id => show(`${address(id, deck.hrefs)}#${id}`)
      mount(view, deck, { start: start.current, picked: bare(back.current), signal, focused, label,
        list: `${BASE}${siteMeta.browse}` })
    }, missing)
    const out = e => {
      const a = e.target.closest?.('a[href]')
      if (!a || a.dataset.card || a.classList.contains('browse-link') || a.getAttribute('target')) return
      const to = new URL(a.href, location.href)
      // Another site's, or a file's, is the browser's to follow
      if (to.origin !== location.origin || /\.\w+$/.test(to.pathname)) return
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return
      e.preventDefault()
      e.stopPropagation()
      read.current = a.dataset.read ?? null
      leave(unbased(to.pathname) + to.search + to.hash)
    }
    // The site's links before the router hears of them; the deck's own once it has passed on them
    document.addEventListener('click', e => { if (!view.contains(e.target)) out(e) }, { signal, capture: true })
    view.addEventListener('click', out, { signal })
    return () => {
      stop.abort()
      view.remove()
      document.documentElement.classList.remove('cards-open')
      scrollTo(0, top)
    }
  }, [on])

  // Off: Esc or Backspace on a page goes back up to the cards, at the card read from them, else
  // the page's own; only once the reader has opened the cards this visit
  useEffect(() => {
    if (on) return
    const up = e => {
      if (!['Escape', 'Backspace'].includes(e.key) || e.repeat || e.defaultPrevented) return
      if (e.altKey || e.ctrlKey || e.metaKey || !opened()) return
      if (e.target.closest?.('input, textarea, select, [contenteditable], [role=dialog], :modal')) return
      const here = bare(Router.asPath)
      open(read.current?.split('#')[0] === here ? read.current : here)
    }
    document.addEventListener('keydown', up)
    return () => document.removeEventListener('keydown', up)
  }, [on])

  return (
    <Link {...props} href={siteMeta.browse} aria-expanded={on} onClick={e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return
      e.preventDefault()
      if (on) leave()
      else open('/')
    }}>{children}</Link>
  )
}
