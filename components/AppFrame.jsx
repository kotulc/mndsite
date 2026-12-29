/** A web app in the window under the navbar (`layout: app`, scripts/ingest.js). The app is a folder
 *  of static files the site serves. It opens in the page's theme (`?theme=dark`) and is told of each
 *  change after (`{ type: 'mnd:theme', theme }`); the page's own query and hash go to it too. */
import { useEffect, useRef, useState } from 'react'
import { useTheme } from 'next-themes'
import { ROOM } from './AppBar'
import siteConfig from '../site.config'
import { DEFAULT_THEME, THEME_MODES } from '../scripts/theme'
import siteMeta from '../public/site-meta.json'

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''


export default function AppFrame({ src, title }) {
  const frame = useRef(null)
  const [address, setAddress] = useState()
  const { theme: picked } = useTheme()
  const theme = THEME_MODES.includes(picked) ? picked : (siteConfig.theme.default ?? DEFAULT_THEME)

  // Known in the browser alone, and set once: a new address would start the app over
  useEffect(() => {
    // What the page says of the app (`/_reader/?view=map`), then what its own address does
    const [at, usual] = src.split('?')
    const query = new URLSearchParams(usual)
    for (const [key, value] of new URLSearchParams(window.location.search)) query.set(key, value)
    query.set('theme', theme)
    // Over the site's cards the reader's side panel stands open, where a page has its sidebar
    const here = window.location.pathname.slice(BASE.length).replace(/\/$/, '')
    if (siteMeta.cards && here === siteMeta.cards) query.set('panel', 'open')
    // The ribbon draws the app's bar where it has room, so the app opens without its own
    if (siteConfig.display.ribbon.length && window.matchMedia(ROOM).matches) query.set('bar', 'host')
    setAddress(`${BASE}${at.replace(/\/$/, '/index.html')}?${query}${window.location.hash}`)
  }, [src])

  const tell = () => frame.current?.contentWindow?.postMessage({ type: 'mnd:theme', theme }, window.location.origin)
  useEffect(tell, [theme])

  return (
    <div className="site-app">
      {address && <iframe ref={frame} src={address} title={title} onLoad={tell} allow="clipboard-read; clipboard-write; fullscreen" />}
    </div>
  )
}
