/** What the search box offers under it: labels to filter by, and off a listing the first pages found.
 *  The arrows move through it while the box keeps the focus; the box asks it to `move` and `enter`. */
import { forwardRef, useEffect, useImperativeHandle, useMemo, useState } from 'react'
import Link from 'next/link'
import { chip_look } from './colormap'
import { label_group, offered, read_text } from './labels'
import { found, pages as rows, shown_phrase } from './pageSearch'
import { highlight, pageSearchMatch, searchHighlights, sectionSearchLabel } from './searchExcerpt'
import { useSiteSearch } from './SiteSearch'

// How many labels are offered: unasked, for words typed, and after `#`
const UNASKED = 10
const TYPED = 6
const NAMING = 24

const PAGES = 6
const ELSEWHERE = 3


function told(row, term, entry) {
  /** A page's line in the panel: where the words are, else what it is about. */
  const phrase = shown_phrase(row, term, entry)
  const match = pageSearchMatch(entry, phrase)
  const own = row.page.desc || row.page.excerpt
  const said = !phrase || phrase.test(row.name) || (own && phrase.test(own)) ? own : match?.excerpt || own
  return { card: match?.card, said }
}


const SearchPanel = forwardRef(function SearchPanel({ id, input, onDone, onAll }, ref) {
  const { onListing, text, labels, content, toggle, global, network } = useSiteSearch()
  const { term, naming } = read_text(text)
  const [active, setActive] = useState(-1)
  const typed = !!text.trim()

  const { rest, offers } = useMemo(() => {
    // A listing shows its labels itself
    if (onListing && !typed) return { offers: [] }
    const { rest, offers } = offered(text, labels, words => found(rows, { labels, term: words, content }))
    return { rest, offers: offers.slice(0, naming !== undefined ? NAMING : typed ? TYPED : UNASKED) }
  }, [text, labels, content, onListing])
  const answered = !onListing && naming === undefined && (!!term || labels.length > 0)
  const pages = useMemo(() => answered ? found(rows, { labels, term, content, ranked: true }) : [], [answered, term, labels, content])
  const others = answered && global.on && term ? (network.results || []).slice(0, ELSEWHERE) : []

  const count = offers.length + Math.min(PAGES, pages.length) + others.length + (answered && pages.length ? 1 : 0)
  const at = Math.min(active, count - 1)
  const option = n => ({ id: `${id}-${n}`, role: 'option', 'aria-selected': n === at, tabIndex: -1, onMouseMove: () => { if (n !== at) setActive(n) } })
  const pick = offer => {
    toggle(offer, rest)
    setActive(-1)
    input.current?.focus({ preventScroll: true })
  }

  useEffect(() => { setActive(-1) }, [text])
  useEffect(() => {
    const box = input.current
    if (at < 0) box?.removeAttribute('aria-activedescendant')
    else {
      box?.setAttribute('aria-activedescendant', `${id}-${at}`)
      document.getElementById(`${id}-${at}`)?.scrollIntoView({ block: 'nearest' })
    }
    return () => box?.removeAttribute('aria-activedescendant')
  }, [at, id])

  useImperativeHandle(ref, () => ({
    move(by) { if (count) setActive((at + by + (at < 0 && by < 0 ? 1 : 0) + count) % count) },
    /** Take the option picked, or while naming a label the first; whether there was one. */
    enter() {
      if (at >= 0) document.getElementById(`${id}-${at}`).click()
      else if (naming && offers.length) pick(offers[0])
      else return false
      return true
    },
  }))

  if (!count && !answered && naming === undefined) return null
  const marks = searchHighlights(term)
  let n = 0
  return <div className="search-panel" onMouseDown={event => event.preventDefault()}>
    <div role="listbox" id={id} aria-label="Suggestions">
      {offers.length > 0 && <div role="group" aria-labelledby={`${id}-labels`}>
        <p className="search-panel-head" id={`${id}-labels`}>{labels.length ? 'Narrow by tag' : 'Filter by tag'}
          {!typed && <small aria-hidden="true"><kbd>#</kbd> lists every tag</small>}</p>
        <div className="search-offers">{offers.map(offer => {
          const look = chip_look(offer.facet, offer.term)
          return <div key={offer.key} {...option(n++)} onClick={() => pick(offer)}
            className={`mnd-chip chip chip-${label_group(offer.facet)}${look.className}`}
            style={look.style}>
            {highlight(offer.term, naming ? searchHighlights(naming) : marks)}<small>{offer.count}</small>
          </div>
        })}</div>
      </div>}
      {pages.length > 0 && <div role="group" aria-labelledby={`${id}-pages`}>
        <p className="search-panel-head" id={`${id}-pages`}>Pages</p>
        {pages.slice(0, PAGES).map(row => {
          const { card, said } = told(row, term, content?.[row.url])
          return <Link key={row.url} {...option(n++)} className="search-page" onClick={onDone}
            href={card ? { pathname: row.url, hash: card.id } : row.url}>
            <b>{highlight(row.name, marks)}{card && <span> › {highlight(sectionSearchLabel(card), marks)}</span>}</b>
            {said && <span>{highlight(said, marks)}</span>}
          </Link>
        })}
      </div>}
      {others.length > 0 && <div role="group" aria-labelledby={`${id}-others`}>
        <p className="search-panel-head" id={`${id}-others`}>Other sites</p>
        {others.map(result => <a key={result.url} {...option(n++)} className="search-page" href={result.url}>
          <b>{highlight(result.title, marks)}</b><span>{result.site.title}{typeof result.summary === 'string' && `: ${result.summary}`}</span>
        </a>)}
      </div>}
      {answered && pages.length > 0 && <div {...option(n++)} className="search-all" onClick={onAll}>
        {pages.length === 1 ? 'See it in Pages' : `See all ${pages.length} pages`}<kbd aria-hidden="true">↵</kbd>
      </div>}
    </div>
    {answered && !pages.length && <p className="search-none" role="status">{content === null && term ? 'Searching…' : 'No matching pages.'}</p>}
    {naming !== undefined && !offers.length && <p className="search-none" role="status">No tag by that name{term || labels.length ? ' among these pages' : ''}.</p>}
  </div>
})

export default SearchPanel
