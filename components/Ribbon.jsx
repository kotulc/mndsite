/**
 * The ribbon (`display.ribbon`): a row of the site's main sections under the navbar, so the navbar
 * keeps to search and icons. A row wider than the window scrolls sideways, its current link in view.
 */
import { useEffect, useRef } from 'react'
import { useRouter } from 'next/router'
import NavbarLink, { is_current } from './NavbarLink'


export default function Ribbon({ links }) {
  const row = useRef(null)
  const { asPath } = useRouter()

  // Scrolled by hand: `scrollIntoView` would move the page too
  useEffect(() => {
    const here = row.current?.querySelector('[aria-current]')
    if (here) row.current.scrollLeft = here.offsetLeft - (row.current.clientWidth - here.offsetWidth) / 2
  }, [asPath])

  // One is current: the nearest above this page, else the site's own root
  const current = links.filter(l => is_current(asPath, l.href)).sort((a, b) => b.href.length - a.href.length)[0]
    ?? links.find(l => l.href === '/')

  if (!links.length) return null
  return (
    <nav className="site-ribbon" aria-label="Sections">
      <div className="site-ribbon-row" ref={row}>
        {links.map(link => <NavbarLink key={link.href} {...link} current={link === current} stay />)}
      </div>
    </nav>
  )
}


export function ribbon_links(ribbon, meta, pages) {
  /** The ribbon's links: those listed, or with `pages`, the content's top level, in its order. A folder
   *  without a page of its own opens at its first. */
  if (ribbon !== 'pages') return ribbon
  return Object.entries(meta).flatMap(([slug, entry]) => {
    const hidden = typeof entry === 'object' && (entry.display === 'hidden' || entry.type === 'separator' || entry.href)
    const page = pages.find(p => p.url === `/${slug}`) || pages.find(p => p.url.startsWith(`/${slug}/`))
    if (hidden || slug === 'index' || !page) return []
    return [{ name: typeof entry === 'string' ? entry : entry.title || page.name, href: `${page.url}/` }]
  })
}
