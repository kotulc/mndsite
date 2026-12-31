/**
 * The ribbon (`display.ribbon`): a row of the site's own collections of pages under the navbar, so the navbar
 * keeps to search and icons. A row wider than the window scrolls sideways, its current link in view.
 * Nothing but these is ever in it: where one is, on a page or in an app, stands above the content (`Breadcrumbs`).
 */
import { useEffect, useRef } from 'react'
import { useRouter } from 'next/router'
import NavbarLink, { bare } from './NavbarLink'
import siteMeta from '../public/site-meta.json'
import { collection_of } from './collections.mjs'


export default function Ribbon({ links }) {
  const row = useRef(null)
  const { asPath } = useRouter()
  // The listing is every site's pages, and in no collection of this one's
  const listing = siteMeta.browse && siteMeta.browse !== '/' && bare(asPath) === siteMeta.browse
  const current = listing ? links.find(({ href }) => bare(href) === siteMeta.browse) : collection_of(links, asPath)

  // Scrolled by hand: `scrollIntoView` would move the page too
  useEffect(() => {
    const here = row.current?.querySelector('[aria-current]')
    const middle = e => { const { left, width } = e.getBoundingClientRect(); return left + width / 2 }
    // The row scrolls, or on a phone the whole ribbon
    if (here) for (const box of [row.current, row.current.parentElement]) box.scrollLeft += middle(here) - middle(box)
  }, [current])

  if (!links.length) return null
  return (
    <nav className="site-ribbon" aria-label="Collections">
      <div className="site-ribbon-row" ref={row}>
        {links.map(link => <NavbarLink key={link.href} name={link.name} href={link.href} current={link === current} />)}
      </div>
    </nav>
  )
}


export function ribbon_links(ribbon, meta, pages) {
  /** The ribbon's links: those listed, or with `pages`, the content's top level, in its order. A folder
   *  without a page of its own opens at its first, and is current on all of them. */
  if (ribbon !== 'pages') return ribbon
  return Object.entries(meta).flatMap(([slug, entry]) => {
    const hidden = typeof entry === 'object' && (entry.display === 'hidden' || entry.type === 'separator' || entry.href)
    const page = pages.find(p => p.url === `/${slug}`) || pages.find(p => p.url.startsWith(`/${slug}/`))
    if (hidden || slug === 'index' || !page) return []
    return [{ name: typeof entry === 'string' ? entry : entry.title || page.name, href: `${page.url}/`, under: `/${slug}/` }]
  })
}
