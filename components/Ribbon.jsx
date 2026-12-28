/**
 * The ribbon (`display.ribbon`): a row of the site's own sections under the navbar, so the navbar
 * keeps to search and icons. It never leaves the site. A row wider than the window scrolls sideways, its current link in view.
 * On an app page it carries the app's own bar too, at its sides (`AppBar`).
 */
import { useEffect, useRef } from 'react'
import { useRouter } from 'next/router'
import { AppTitle, AppTools, useAppBar } from './AppBar'
import NavbarLink, { is_current } from './NavbarLink'


export default function Ribbon({ links, app = false }) {
  /** `app` says the page is an app's: without links, the ribbon is there for its bar alone. */
  const row = useRef(null)
  const { asPath } = useRouter()

  const bar = useAppBar(asPath.replace(/[?#].*$/, ''))

  // One is current: the nearest above this page
  const current = links.filter(l => is_current(asPath, l.under ?? l.href)).sort((a, b) => b.href.length - a.href.length)[0]

  // Scrolled by hand: `scrollIntoView` would move the page too
  useEffect(() => {
    const here = row.current?.querySelector('[aria-current]')
    if (here) row.current.scrollLeft = here.offsetLeft - (row.current.clientWidth - here.offsetWidth) / 2
  }, [current])

  if (!links.length && !app) return null
  return (
    <nav className={`site-ribbon${bar ? ' site-ribbon-app' : ''}`} aria-label="Sections">
      {bar && <AppTitle {...bar} />}
      {!links.length ? <span /> : <div className="site-ribbon-row" ref={row}>
        {links.map(link => <NavbarLink key={link.href} {...link} current={link === current} />)}
      </div>}
      {bar && <AppTools {...bar} />}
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
