/**
 * The right sidebar: Description, Page sections, Related Pages, Recent Posts, in that order.
 *
 * Above the xl breakpoint Nextra lists the sections itself; TocTitle puts the description
 * above them and TocExtra the rest below.
 */
import Link from 'next/link'
import { useEffect, useId, useRef, useState } from 'react'
import { useSection, find_page } from './SectionContext'
import siteConfig from '../site.config'
import siteMeta from '../public/site-meta.json'


// Longest entry name rendered in full; past this, Sections and Related elide. Sized to
// one line of a panel column (12rem) so a capped name never wraps.
const NAME_CAP = 26

// The sidebar's blocks, always in this order
const ORDER = ['description', 'sections', 'related', 'recent']


export function cap_name(name) {
  /** Elide a long entry name, breaking on the last whole word that fits. */
  const text = String(name || '')
  if (text.length <= NAME_CAP) return text
  return `${text.slice(0, NAME_CAP).replace(/\s+\S*$/, '')}…`
}


function external_label(href) {
  try { return new URL(href).hostname.replace(/^www\./, '') }
  catch { return href }
}


function tell_apart(items) {
  /** Outside links that share a host, told apart by where they go: `mndmap (github.com)`. */
  const hosts = items.filter(item => item.external).map(item => item.name)
  return items.map(item => {
    const shared = item.external && hosts.filter(host => host === item.name).length > 1
    const place = shared && new URL(item.href).pathname.split('/').filter(Boolean).at(-1)
    return place ? { ...item, name: `${decode(place)} (${item.name})` } : item
  })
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
      if (seen.has(href)) continue
      seen.add(href)
      items.push({ href, name: external_label(href), external: true })
    }
    // Fragments / unresolved internals are dropped — not useful in Related
  }

  for (const r of page.related || []) {
    if (!r?.url || seen.has(r.url)) continue
    seen.add(r.url)
    items.push({ href: r.url, name: r.name, external: /^https?:\/\//i.test(r.url) })
  }

  return items
}


function site_links() {
  /** The site's own `related_links`, offered on every page. */
  return (siteConfig.related_links || []).map(link => ({ ...link, external: /^https?:\/\//i.test(link.href) }))
}


function bare(href) {
  /** A link without its trailing slash, for comparing pages. */
  return String(href).replace(/(.)\/$/, '$1')
}


function Label({ children }) {
  return <p className="panel-label">{children}</p>
}


function Description({ page }) {
  return (
    <div className="page-contents-block page-contents-summary">
      <Label>Description</Label>
      <p className="page-contents-desc">{page.desc}</p>
    </div>
  )
}


function Sections({ sections, on_navigate, format_name }) {
  return (
    <div className="page-contents-block">
      <Label>Page sections</Label>
      <ul className="page-contents-list">
        {sections.map((section, i) => {
          const id = section.id
          return (
            <li key={`${section.name}-${i}`} className={section.level >= 3 ? 'page-contents-sub' : undefined}>
              <a
                href={`#${id}`}
                title={section.name}
                onClick={on_navigate}
              >
                {format_name(section.name)}
              </a>
            </li>
          )
        })}
      </ul>
    </div>
  )
}


function SidebarLinks({ label, links, format_name }) {
  return (
    <div className="page-contents-block">
      <Label>{label}</Label>
      <div className="page-contents-links">
        {links.map(({ href, name, external }) => (
          <div key={href} className="related-link">
            {external
              ? <a href={href} title={name} target="_blank" rel="noopener noreferrer">{format_name(name)}</a>
              : <Link href={href} title={name}>{format_name(name)}</Link>}
          </div>
        ))}
      </div>
    </div>
  )
}


function ContentsToggle({ children, render_header }) {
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
        <button type="button" className="mnd-tool icon-link page-contents-toggle" ref={button}
          aria-label="Page contents" aria-expanded={open} aria-controls={id} title="Page contents"
          onClick={() => set_open(!open)}>
          <span className="page-contents-icon" aria-hidden="true">i</span>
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
  const { page, sections } = useSection()
  if (!page) return render_header?.() ?? null

  // Related: this site's pages, then outside links. Neither it nor Recent Posts lists this page
  const seen = new Set([bare(page.url)])
  const unique = item => !seen.has(bare(item.href)) && seen.add(bare(item.href))
  const related = order.includes('related') ? [...tell_apart(related_items(page)), ...site_links()].filter(unique) : []
  related.sort((a, b) => a.external - b.external)
  const posts = (siteMeta.recent_posts || []).filter(post => bare(post.href) !== bare(page.url)).slice(0, 3)
  const format_name = render_header ? name => name : cap_name

  // Always in this order; `order` only chooses which appear, and empty blocks are left out
  const blocks = {
    description: page.desc && <Description key="description" page={page} />,
    sections: sections.length > 0 &&
      <Sections key="sections" sections={sections} on_navigate={on_navigate} format_name={format_name} />,
    related: related.length > 0 &&
      <SidebarLinks key="related" label="Related Pages" links={related} format_name={format_name} />,
    recent: posts.length > 0 &&
      <SidebarLinks key="recent" label="Recent Posts" links={posts} format_name={format_name} />,
  }
  const items = ORDER.filter(name => name === 'recent' || order.includes(name))
    .map(name => blocks[name]).filter(Boolean)
  if (!items.length) return render_header?.() ?? null

  const contents = <div className="page-contents">{items}</div>
  if (!render_header) return contents

  return (
    <ContentsToggle key={page.url} render_header={render_header}>
      {contents}
    </ContentsToggle>
  )
}


const TOC_TAIL = siteConfig.display.toc.filter(item => item !== 'sections')


export function TocTitle() {
  /** The head of the wide sidebar, above Nextra's list of sections: the description, then the
   *  list's label. Spans only, as Nextra wraps it in a <p>. */
  const { page } = useSection()
  const desc = siteConfig.display.toc.includes('description') && page?.desc
  return <>
    {desc && <span className="page-contents-block toc-description">
      <span className="panel-label">Description</span>
      <span className="page-contents-desc">{desc}</span>
    </span>}
    <span className="panel-label page-contents-heading">Page sections</span>
  </>
}


export function TocHeading({ children }) {
  /** Nextra's sidebar heading slot, capped the way our own lists are. */
  if (typeof children !== 'string') return children
  return <span title={children}>{cap_name(children)}</span>
}


export function TocExtra() {
  /** The wide sidebar below its sections; the description is in TocTitle when there are any. */
  const { sections } = useSection()
  return <PageContents order={sections.length ? TOC_TAIL.filter(item => item !== 'description') : TOC_TAIL} />
}
