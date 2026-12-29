/**
 * The ribbon (`display.ribbon`): a row of the site's own sections under the navbar, so the navbar
 * keeps to search and icons. It never leaves the site. A row wider than the window scrolls sideways, its current link in view.
 * On an app page it carries the app's own bar too, at its sides (`AppBar`).
 */
import { useEffect, useRef } from 'react'
import { useRouter } from 'next/router'
import { AppTitle, AppTools, useAppBar } from './AppBar'
import NavbarLink from './NavbarLink'
import { group_of } from './groups'


export default function Ribbon({ links, app = false }) {
  /** `app` says the page is an app's: without links, the ribbon is there for its bar alone. */
  const row = useRef(null)
  const { asPath } = useRouter()

  const bar = useAppBar(asPath.replace(/[?#].*$/, ''))

  const current = group_of(links, asPath)

  // Scrolled by hand: `scrollIntoView` would move the page too
  useEffect(() => {
    const here = row.current?.querySelector('[aria-current]')
    const middle = e => { const { left, width } = e.getBoundingClientRect(); return left + width / 2 }
    // The row scrolls, or on a phone the whole ribbon
    if (here) for (const box of [row.current, row.current.parentElement]) box.scrollLeft += middle(here) - middle(box)
  }, [current])

  if (!links.length && !app) return null
  return (
    <nav className="site-ribbon" aria-label="Sections">
      {/* One for each column of the frame (styles/frame.css), empty or not */}
      {bar?.title ? <AppTitle {...bar} /> : <span />}
      {!links.length ? <span /> : <div className="site-ribbon-row" ref={row}>
        {links.map(link => <NavbarLink key={link.href} name={link.name} href={link.href} current={link === current} />)}
      </div>}
      {bar ? <div className="site-ribbon-end"><AppTools {...bar} /></div> : <span />}
    </nav>
  )
}


export function ribbon_links(ribbon, meta, pages) {
  /** The ribbon's links: none with `app`, those listed, or with `pages`, the content's top level, in its order. A folder
   *  without a page of its own opens at its first, and is current on all of them. */
  if (ribbon === 'app') return []
  if (ribbon !== 'pages') return ribbon
  return Object.entries(meta).flatMap(([slug, entry]) => {
    const hidden = typeof entry === 'object' && (entry.display === 'hidden' || entry.type === 'separator' || entry.href)
    const page = pages.find(p => p.url === `/${slug}`) || pages.find(p => p.url.startsWith(`/${slug}/`))
    if (hidden || slug === 'index' || !page) return []
    return [{ name: typeof entry === 'string' ? entry : entry.title || page.name, href: `${page.url}/`, under: `/${slug}/` }]
  })
}
