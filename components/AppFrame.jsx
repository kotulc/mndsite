/** A web app in the window under the navbar (`layout: app`, scripts/ingest.js). The app is a folder
 *  of static files the site serves. It opens in the page's theme (`?theme=dark`) and is told of each
 *  change after (`{ type: 'mnd:theme', theme }`); the page's own query and hash go to it too, with the address of the
 *  site (`site`) and of the index it belongs to (`hub`). Where one is in the app is kept in the page's address
 *  (`{ type: 'mnd:at', search, hash }` from the app), and going to another place there is a step of the page's own (`step`),
 *  which Back and Forward tell the app of (`mnd:go`). So a reload, a link and Back all work as on any page. */
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import { useTheme } from 'next-themes'
import siteConfig from '../site.config'
import { DEFAULT_THEME, THEME_MODES } from '../scripts/theme'
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''


export default function AppFrame({ src, title }) {
  const frame = useRef(null)
  const router = useRouter()
  // Where the app is, as the page last knew
  const place = useRef(null)
  const [address, setAddress] = useState()
  const { theme: picked } = useTheme()
  const theme = THEME_MODES.includes(picked) ? picked : (siteConfig.theme.default ?? DEFAULT_THEME)

  // Known in the browser alone, and set once: a new address would start the app over
  useEffect(() => {
    // What the page says of the app (`/_reader/?view=map`), then what its own address does
    const [at, usual] = src.split('?')
    const query = new URLSearchParams(usual)
    for (const [key, value] of new URLSearchParams(window.location.search)) query.set(key, value)
    place.current = window.location.search + window.location.hash
    query.set('theme', theme)
    query.set('site', `${window.location.origin}${BASE}/`)
    if (siteConfig.network) query.set('hub', new URL(siteConfig.network, window.location.origin).href)
    setAddress(`${BASE}${at.replace(/\/$/, '/index.html')}?${query}${window.location.hash}`)
  }, [src])

  const tell = () => frame.current?.contentWindow?.postMessage({ type: 'mnd:theme', theme }, window.location.origin)
  useEffect(tell, [theme])

  useEffect(() => {
    const hear = ({ origin, source, data }) => {
      if (origin !== window.location.origin || source !== frame.current?.contentWindow || data?.type !== 'mnd:at') return
      if (typeof data.search !== 'string' || typeof data.hash !== 'string') return
      const to = data.search + data.hash
      if (to === place.current) return
      place.current = to
      const path = window.location.pathname.slice(BASE.length)
      router[data.step ? 'push' : 'replace'](path + to, undefined, { shallow: true, scroll: false })
    }
    window.addEventListener('message', hear)
    return () => window.removeEventListener('message', hear)
  }, [router])

  // Back or Forward went to another place in the same app
  useEffect(() => {
    const { search, hash } = window.location
    if (!address || search + hash === place.current) return
    place.current = search + hash
    frame.current?.contentWindow?.postMessage({ type: 'mnd:go', search, hash }, window.location.origin)
  }, [router.asPath, address])

  return (
    <div className="site-app">
      {address && <iframe ref={frame} src={address} title={title} onLoad={tell} allow="clipboard-read; clipboard-write; fullscreen" />}
    </div>
  )
}
