/** What the search box offers under it: labels to filter by, and off a listing the first pages found, site by site.
 *  The arrows move through it while the box keeps the focus; the box asks it to `move` and `enter`. */
import { forwardRef, useEffect, useImperativeHandle, useMemo, useState } from 'react'
import Link from 'next/link'
import { chip_look } from './colormap'
import { drawn } from './cardface.mjs'
import { label_group, offered, read_text, used_on } from './labels'
import { found, matched, pages as rows } from './pageSearch'
import { highlight, searchHighlights, sectionSearchLabel } from './searchExcerpt'
import { SiteMark } from './SiteIcon'
import { useSiteSearch } from './SiteSearch'
import useResults from './useResults'

// How many labels are offered for words typed, or beside those held; with neither, every one is
const TYPED = 6
const HELD = 10

// How many pages are told of this site, and of each other one, and how many of those
const PAGES = 4
const ELSEWHERE = 2
const SITES = 4


const SearchPanel = forwardRef(function SearchPanel({ id, input, onDone, onAll }, ref) {
  const search = useSiteSearch()
  const { onListing, text, labels, content, toggle, app, change } = search
  const { groups } = useResults()
  const { term, naming } = read_text(text)
  const [active, setActive] = useState(-1)
  const typed = !!text.trim()

  const { rest, offers } = useMemo(() => {
    const { rest, offers } = offered(text, labels, words => found(rows, { labels, term: words, content }))
    return { rest, offers: naming !== undefined ? offers : offers.slice(0, typed ? TYPED : labels.length ? HELD : undefined) }
  }, [text, labels, content])
  const answered = !onListing && naming === undefined && (!!term || labels.length > 0)
  const told = !answered ? [] : [...groups.filter(({ own }) => own), ...groups.filter(({ own }) => !own).slice(0, SITES)]
    .map(group => ({ ...group, best: group.rows.slice(0, group.own ? PAGES : ELSEWHERE) }))
  const total = answered ? groups.reduce((n, { rows }) => n + rows.length, 0) : 0

  const here = naming === undefined && app?.items || []
  // With nothing asked, the way to every page
  const browse = !onListing && !typed && !labels.length && rows.length > 0

  const count = here.length + offers.length + told.reduce((n, { best }) => n + best.length, 0) + (browse || total ? 1 : 0)
  const at = Math.min(active, count - 1)
  const option = n => ({ id: `${id}-${n}`, role: 'option', 'aria-selected': n === at, tabIndex: -1, onMouseMove: () => { if (n !== at) setActive(n) } })
  const choose = item => { app.pick(item.id); change({ text: '' }); onDone() }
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
      else if (here.length) choose(here[0])
      else return false
      return true
    },
  }))

  if (!count && !answered && naming === undefined) return null
  const marks = searchHighlights(term)
  let n = 0
  return <div className="search-panel" onMouseDown={event => event.preventDefault()}>
    <div role="listbox" id={id} aria-label="Suggestions">
      {here.length > 0 && <div role="group" aria-labelledby={`${id}-here`}>
        <p className="search-panel-head" id={`${id}-here`}>In this view</p>
        {here.map(item => <div key={item.id} {...option(n++)} className="search-page search-here" onClick={() => choose(item)}>
          {item.icon && <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" dangerouslySetInnerHTML={{ __html: drawn(item.icon) }} />}
          <b>{highlight(item.label, marks)}</b>{typeof item.detail === 'string' && <span>{item.detail}</span>}
        </div>)}
      </div>}
      {offers.length > 0 && <div role="group" aria-labelledby={`${id}-labels`}>
        <p className="search-panel-head" id={`${id}-labels`}>{labels.length ? 'Narrow by tag' : 'Filter by tag'}</p>
        <div className="search-offers">{offers.map(offer => {
          const look = chip_look(offer.facet, offer.term)
          return <div key={offer.key} {...option(n++)} onClick={() => pick(offer)} title={used_on(offer, search)}
            className={`mnd-chip chip chip-${label_group(offer.facet)}${look.className}`}
            style={look.style}>
            {highlight(offer.term, naming ? searchHighlights(naming) : marks)}
          </div>
        })}</div>
      </div>}
      {told.map(({ name, own, icon, rows: all, best }, i) => <div key={name} role="group" className="search-site" aria-labelledby={`${id}-site-${i}`}>
        <p className="search-site-head" id={`${id}-site-${i}`}><SiteMark own={own} icon={icon} name={name} size={18} />{name}<span className="mnd-count">{all.length}</span></p>
        {best.map(row => {
          const { card, said } = own ? matched(row, term, content?.[row.url]) : { said: row.page.desc }
          return <Link key={row.url} {...option(n++)} className="search-page" onClick={onDone}
            href={card ? { pathname: row.url, hash: card.id } : row.url}>
            <b>{highlight(row.name, marks)}</b><span>{card && <>{highlight(sectionSearchLabel(card), marks)}: </>}{highlight(said, marks)}</span>
          </Link>
        })}
      </div>)}
      {(browse || total > 0) && <div {...option(n++)} className="search-all" onClick={onAll}>
        {browse ? 'Browse all pages' : total === 1 ? 'See it in Pages' : `See all ${total} pages`}<kbd aria-hidden="true">↵</kbd>
      </div>}
    </div>
    {answered && !total && <p className="search-none" role="status">{content === null && term ? 'Searching…' : 'No matching pages.'}</p>}
    {naming !== undefined && !offers.length && <p className="search-none" role="status">No tag by that name{term || labels.length ? ' among these pages' : ''}.</p>}
  </div>
})

export default SearchPanel
