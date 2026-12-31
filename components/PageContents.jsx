/**
 * The right sidebar: sections that fold: Description, Sections, Media, Activity, Related, in that order.
 * `display.toc` chooses which. Below the xl breakpoint the same blocks open from a button beside the title.
 */
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useEffect, useId, useRef, useState } from 'react'
import Block from './Block'
import PageActivity from './PageActivity'
import PageMedia from './PageMedia'
import { useSection, find_page } from './SectionContext'
import { folder_of } from './useResults'
import siteConfig from '../site.config'
import siteMeta from '../public/site-meta.json'


// Longest entry name rendered in full; past this, Sections and Related elide. Sized to
// one line of a panel column (12rem) so a capped name never wraps.
const NAME_CAP = 26

// The sidebar's blocks, always in this order
const ORDER = ['feed', 'browse', 'description', 'sections', 'media', 'activity', 'related']


// The Feed's and the Pages listing's own, with what they count, so no other page loads them
const FeedBlocks = dynamic(() => import('./feed/FeedBlocks'))
const BrowseBlocks = dynamic(() => import('./BrowseBlocks'))


export function cap_name(name) {
  /** Elide a long entry name, breaking on the last whole word that fits. */
  const text = String(name || '')
  if (text.length <= NAME_CAP) return text
  return `${text.slice(0, NAME_CAP).replace(/\s+\S*$/, '')}…`
}


function decode(text) {
  try { return decodeURIComponent(text) }
  catch { return text }
}


function related_items(page) {
  /** Related entries: resolved internal links, intentional external links, then related[]. */
  const items = []
  const seen = new Set()

  for (const href of page.links || []) {
    const linked = find_page(href)
    if (linked) {
      if (seen.has(linked.url)) continue
      seen.add(linked.url)
      items.push({ href: linked.url, name: linked.name, external: false })
      continue
    }
    if (/^https?:\/\//i.test(href)) {
      // One page, whichever of its places are linked to
      const place = href.split('#')[0]
      if (seen.has(place)) continue
      seen.add(place)
      items.push({ href, name: page.link_names?.[href], external: true })
    }
    // Fragments / unresolved internals are dropped — not useful in Related
  }

  for (const r of page.related || []) {
    if (!r?.url || seen.has(r.url)) continue
    seen.add(r.url)
    // A bare address was given no name
    items.push({ href: r.url, name: r.name !== r.url ? r.name : find_page(r.url)?.name, external: /^https?:\/\//i.test(r.url) })
  }

  return items
}


const OWN_HOST = siteConfig.rss?.site_url && new URL(siteConfig.rss.site_url).host

const same = (a, b) => a.toLowerCase() === String(b).toLowerCase()

function told({ href, name, external }) {
  /** A related page as one step and its name: the folder it is in here, else this site; or the site it is on, else its host. */
  if (!external) {
    // A folder's own page is in the one above
    const folder = folder_of({ url: bare(String(href).replace(/[?#].*$/, '')) }).split(' / ').filter(step => !same(step, name || '')).at(-1)
    return { place: folder || siteConfig.title, name: name || href }
  }
  const { host, pathname } = new URL(href)
  const short = host.replace(/^www\./, '')
  // One the page gives no name goes by the end of its address
  if (!name || name === href || same(short, name)) return { place: short, name: decode(pathname.split('/').filter(Boolean).at(-1) ?? 'Home') }
  // One host may serve a site in each of its folders
  const site = (host === OWN_HOST || host.endsWith('.github.io')) && pathname.split('/')[1] || short
  return { place: same(site, name) ? short : site, name }
}


function site_links() {
  /** The site's own `related_links`, offered on every page. */
  return (siteConfig.related_links || []).map(link => ({ ...link, external: /^https?:\/\//i.test(link.href) }))
}


function bare(href) {
  /** A link without its trailing slash, for comparing pages. */
  return String(href).replace(/(.)\/$/, '$1')
}


function useReadingAt(sections, on) {
  /** The section being read: the last whose heading has passed the top of the window, of those that are shown. */
  const [at, setAt] = useState()
  useEffect(() => {
    if (!on || !sections.length) return undefined
    const heads = sections.map(({ id }) => document.getElementById(id)).filter(Boolean)
    let frame = 0
    const look = () => {
      frame = 0
      setAt(heads.filter(head => head.offsetParent && head.getBoundingClientRect().top < window.innerHeight / 4).at(-1)?.id)
    }
    const scrolled = () => { frame ||= requestAnimationFrame(look) }
    look()
    window.addEventListener('scroll', scrolled, { passive: true })
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', scrolled) }
  }, [sections, on])
  return at
}


function Sections({ page, sections, on_navigate, format_name }) {
  // Where the page folds into reading cards, those open are marked by components/ReadingSections.jsx
  const at = useReadingAt(sections, !page.reading_cards)
  return (
    <Block name="Sections" count={sections.length}>
      <ul className="page-contents-list mnd-rows">
        {sections.map(({ id, name, level }, i) => (
          <li key={`${name}-${i}`} className={level >= 3 ? 'page-contents-sub' : undefined}>
            <a href={`#${id}`} title={name} onClick={on_navigate} aria-current={at && at === id ? 'location' : undefined}><span>{format_name(name)}</span></a>
          </li>
        ))}
      </ul>
    </Block>
  )
}


function Related({ links }) {
  return (
    <Block name="Related" count={links.length}>
      <ul className="mnd-rows side-lines page-contents-related">
        {links.map(link => {
          const { href, external } = link
          const { place, name } = told(link)
          const said = <><small>{place}</small><span>{name}</span></>
          const title = `${place} / ${name}`
          return <li key={href}>{external ? <a href={href} title={title}>{said}</a> : <Link href={href} title={title}>{said}</Link>}</li>
        })}
      </ul>
    </Block>
  )
}


function ContentsToggle({ label, children, render_header }) {
  const [open, set_open] = useState(false)
  const id = useId()
  const button = useRef(null)
  const panel = useRef(null)

  useEffect(() => {
    if (open) panel.current.focus()
  }, [open])

  function close_on_escape(event) {
    if (event.key !== 'Escape') return
    event.stopPropagation()
    set_open(false)
    button.current.focus()
  }

  return (
    <>
      {render_header(
        <button type="button" className={`mnd-tool ${label ? 'mnd-tool-text' : 'icon-link'} page-contents-toggle`} ref={button}
          aria-label={label ? undefined : 'Page contents'} aria-expanded={open} aria-controls={id} title={label ? undefined : 'Page contents'}
          onClick={() => set_open(!open)}>
          {label ?? <span className="page-contents-icon" aria-hidden="true">i</span>}
        </button>
      )}
      <section id={id} className="page-contents-panel" ref={panel} tabIndex={-1}
        aria-label="Page contents" hidden={!open} onKeyDown={close_on_escape}>
        {children}
      </section>
    </>
  )
}


export default function PageContents({ order, on_navigate, render_header }) {
  const { page: listed, sections } = useSection()
  const { pathname } = useRouter()
  const feed = Boolean(siteConfig.feed?.path) && bare(pathname) === bare(siteConfig.feed.path)
  const browse = Boolean(siteMeta.browse) && bare(pathname) === siteMeta.browse
  const listing = feed || browse
  // A listing nobody wrote is in no list of pages
  const page = listed ?? (listing ? { url: bare(pathname) } : null)
  if (!page) return render_header?.() ?? null

  // Related: this site's pages, then outside links, never this page
  const seen = new Set([bare(page.url)])
  const unique = item => !seen.has(bare(item.href)) && seen.add(bare(item.href))
  const related = order.includes('related') ? [...related_items(page), ...site_links()].filter(unique) : []
  related.sort((a, b) => a.external - b.external)
  const format_name = render_header ? name => name : cap_name

  // Always in this order; `order` only chooses which appear, and a block with nothing to say is left out
  const has = {
    description: Boolean(page.desc), sections: sections.length > 0, related: related.length > 0,
    // A listing is all media and news already
    feed, browse, media: !listing, activity: !listing && Boolean(siteConfig.network || (siteMeta.recent_posts || []).some(post => bare(post.href) !== bare(page.url))),
  }
  const shown = ORDER.filter(name => (name === 'feed' || name === 'browse' || order.includes(name)) && has[name])
  // Media is known only in the browser, so it alone is no reason for a button that may open nothing
  if (!shown.some(name => name !== 'media')) return render_header?.() ?? null

  const blocks = {
    description: () => <Block key="description" name="Description"><p className="page-contents-desc">{page.desc}</p></Block>,
    feed: () => <FeedBlocks key="feed" />,
    browse: () => <BrowseBlocks key="browse" />,
    sections: () => <Sections key="sections" page={page} sections={sections} on_navigate={on_navigate} format_name={format_name} />,
    media: () => <PageMedia key="media" url={page.url} />,
    activity: () => <PageActivity key="activity" page={page} />,
    related: () => <Related key="related" links={related} />,
  }
  const contents = <div className="page-contents mnd-side">{shown.map(name => blocks[name]())}</div>
  if (!render_header) return contents

  return (
    <ContentsToggle key={page.url} label={listing ? 'Filter' : undefined} render_header={render_header}>
      {contents}
    </ContentsToggle>
  )
}
