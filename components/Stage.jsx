/** Projects or pages on a stage (a `stage` block): one large at a time, its neighbours at the sides,
 *  scanned by scrolling, swiping, the arrows or, where the ribbon links to them, the ribbon. The one on
 *  stage is marked there, and pressing another brings it here before it is opened. */
import { useCallback, useEffect, useRef, useState } from 'react'
import siteMeta from '../public/site-meta.json'

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''
const at = url => /^\/(?!\/)/.test(url) ? BASE + url : url
const same = (a, b) => a.replace(/\/+$/, '') === b.replace(/\/+$/, '')


export function page_items(folder) {
  /** A folder's pages as items, its own index left out. */
  const root = folder.replace(/\/*$/, '/')
  return siteMeta.pages.filter(p => p.url.startsWith(root) && !p.url.slice(root.length).includes('/') && p.url !== root)
    .map(p => ({ title: p.name, url: `${p.url}/`, text: p.desc, image: p.cover?.url ?? p.cover?.src }))
}


export default function Stage({ items, pages }) {
  const shown = items ?? page_items(pages)
  const row = useRef(null)
  const [on, setOn] = useState(0)

  // Where each stands is read from the row itself, so a swipe, a key and a link all agree
  const bring = useCallback(i => {
    const slide = row.current?.children[i]
    if (slide) row.current.scrollTo({ left: slide.offsetLeft - (row.current.clientWidth - slide.offsetWidth) / 2,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [])
  const scrolled = () => {
    const middle = row.current.scrollLeft + row.current.clientWidth / 2
    const far = [...row.current.children].map(s => Math.abs(s.offsetLeft + s.offsetWidth / 2 - middle))
    setOn(far.indexOf(Math.min(...far)))
  }

  useEffect(() => {
    if (shown[on]) window.dispatchEvent(new CustomEvent('site:ribbon', { detail: { at: shown[on].url } }))
  }, [on])
  useEffect(() => {
    const pick = e => {
      const i = shown.findIndex(s => same(s.url, e.detail.href))
      if (i < 0 || i === on) return
      e.preventDefault()
      bring(i)
    }
    window.addEventListener('site:ribbon-pick', pick)
    return () => window.removeEventListener('site:ribbon-pick', pick)
  }, [on, bring])

  const keys = e => {
    const to = { ArrowRight: on + 1, ArrowLeft: on - 1, Home: 0, End: shown.length - 1 }[e.key]
    if (to === undefined || e.metaKey || e.ctrlKey || e.altKey) return
    e.preventDefault()
    bring(Math.max(0, Math.min(shown.length - 1, to)))
  }
  if (!shown.length) return null
  const { title, text, url, links = [] } = shown[on]

  return (
    <section className="site-stage" aria-roledescription="carousel" aria-label="Projects" onKeyDown={keys}>
      <div className="site-stage-row" ref={row} onScroll={scrolled}>
        {shown.map((s, i) => (
          <a key={s.url} href={at(s.url)} className="site-stage-item" aria-current={i === on || undefined} aria-label={i === on ? `Open ${s.title}` : `Show ${s.title}`}
            onClick={e => { if (i !== on && !e.metaKey && !e.ctrlKey) { e.preventDefault(); bring(i) } }}>
            {s.image ? <img src={at(s.image)} alt="" draggable={false} /> : <span>{s.title}</span>}
          </a>
        ))}
      </div>
      <div className="site-stage-told">
        <button type="button" aria-label="The one before" disabled={!on} onClick={() => bring(on - 1)}>←</button>
        <div aria-live="polite">
          <h2>{title}</h2>
          {text && <p>{text}</p>}
          <p><a className="site-stage-open" href={at(url)}>Open {title}</a>
            {links.map(l => <a key={l.url} href={at(l.url)}>{l.title}</a>)}</p>
        </div>
        <button type="button" aria-label="The next one" disabled={on === shown.length - 1} onClick={() => bring(on + 1)}>→</button>
      </div>
    </section>
  )
}
