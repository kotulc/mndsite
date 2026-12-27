/**
 * The ribbon (`display.ribbon`): a row of the site's main sections under the navbar, so the navbar
 * keeps to search and icons. A row wider than the window scrolls sideways, its current link in view.
 * On an app page it carries the app's own bar too, at its sides (`AppBar`). A page can steer it: a
 * `site:ribbon` event with `{ at: href }` marks a link, and each link pressed is offered first as a
 * cancelable `site:ribbon-pick` with its `{ href }`.
 */
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import { AppTitle, AppTools, useAppBar } from './AppBar'
import NavbarLink, { is_current } from './NavbarLink'


export default function Ribbon({ links }) {
  const row = useRef(null)
  const { asPath } = useRouter()

  const page = asPath.replace(/[?#].*$/, '')
  const bar = useAppBar(page)

  // The link a page marks, until the reader leaves it
  const [marked, setMarked] = useState()
  useEffect(() => {
    const mark = e => setMarked(e.detail.at)
    window.addEventListener('site:ribbon', mark)
    return () => window.removeEventListener('site:ribbon', mark)
  }, [])
  useEffect(() => () => setMarked(undefined), [page])

  // One is current: the one marked, else the nearest above this page, else the site's own root
  const current = links.find(l => marked && l.href.replace(/\/+$/, '') === marked.replace(/\/+$/, ''))
    ?? links.filter(l => is_current(asPath, l.href)).sort((a, b) => b.href.length - a.href.length)[0]
    ?? links.find(l => l.href === '/')

  // Scrolled by hand: `scrollIntoView` would move the page too
  useEffect(() => {
    const here = row.current?.querySelector('[aria-current]')
    if (here) row.current.scrollLeft = here.offsetLeft - (row.current.clientWidth - here.offsetWidth) / 2
  }, [current])

  const pick = href => e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    if (!window.dispatchEvent(new CustomEvent('site:ribbon-pick', { detail: { href }, cancelable: true }))) e.preventDefault()
  }

  if (!links.length) return null
  return (
    <nav className={`site-ribbon${bar ? ' site-ribbon-app' : ''}`} aria-label="Sections">
      {bar && <AppTitle {...bar} />}
      <div className="site-ribbon-row" ref={row}>
        {links.map(link => <NavbarLink key={link.href} {...link} current={link === current} stay onClick={pick(link.href)} />)}
      </div>
      {bar && <AppTools {...bar} />}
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
