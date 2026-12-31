/** Projects or pages on a stage (a `stage` block): one large at a time, its neighbours at the sides,
 *  scanned by scrolling, swiping, the arrows or the dots. It opens on the middle one, with neighbours at both sides. A neighbour pressed comes on stage first. */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import siteMeta from '../public/site-meta.json'

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''
const at = url => /^\/(?!\/)/.test(url) ? BASE + url : url


function links_of({ open, learn, docs, url }) {
  /** Where an item leads: its app, what explains it, and its own docs; the first is the picture's. */
  return [['Open', open ?? url], ['Learn', learn], ['Docs', docs]].filter(([, to]) => to).map(([name, to]) => ({ name, url: to }))
}


export function page_item(p) {
  return { title: p.name, url: `${p.url.replace(/\/$/, '')}/`, text: p.desc, image: p.cover?.url ?? p.cover?.src }
}


export function page_items(folder) {
  /** A folder's pages as items, its own index left out. */
  const root = folder.replace(/\/*$/, '/')
  return siteMeta.pages.filter(p => p.url.startsWith(root) && !p.url.slice(root.length).includes('/') && p.url !== root)
    .map(page_item)
}


export default function Stage({ items, pages }) {
  const shown = items ?? page_items(pages)
  const row = useRef(null)
  const middle = Math.max(0, Math.floor((shown.length - 1) / 2))
  const [on, setOn] = useState(middle)

  // Where each stands is read from the row itself, so a swipe, a key and a dot all agree
  const bring = (i, behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth') => {
    const slide = row.current?.children[i]
    if (slide) row.current.scrollTo({ left: slide.offsetLeft - (row.current.clientWidth - slide.offsetWidth) / 2, behavior })
  }
  useBrowserLayoutEffect(() => { if (middle) bring(middle, 'instant') }, [middle])
  const scrolled = () => {
    const centre = row.current.scrollLeft + row.current.clientWidth / 2
    const far = [...row.current.children].map(s => Math.abs(s.offsetLeft + s.offsetWidth / 2 - centre))
    setOn(far.indexOf(Math.min(...far)))
  }

  const keys = e => {
    const to = { ArrowRight: on + 1, ArrowLeft: on - 1, Home: 0, End: shown.length - 1 }[e.key]
    if (to === undefined || e.metaKey || e.ctrlKey || e.altKey) return
    e.preventDefault()
    bring(Math.max(0, Math.min(shown.length - 1, to)))
  }
  if (!shown.length) return null
  const { title, text } = shown[on]

  return (
    <section className="site-stage" aria-roledescription="carousel" aria-label="Showcase" onKeyDown={keys}>
      <div className="site-stage-row" ref={row} onScroll={scrolled}>
        {shown.map((s, i) => (
          <a key={i} href={at(links_of(s)[0].url)} className="site-stage-item" aria-current={i === on || undefined} aria-label={i === on ? `Open ${s.title}` : `Show ${s.title}`}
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
          <p className="site-stage-links">{links_of(shown[on]).map(l => <a key={l.name} href={at(l.url)} aria-label={`${l.name}: ${title}`}>{l.name}</a>)}</p>
          <p className="site-stage-dots">{shown.map((s, i) => (
            <button key={i} type="button" title={s.title} aria-label={`Show ${s.title}`} aria-current={i === on || undefined} onClick={() => bring(i)} />
          ))}</p>
        </div>
        <button type="button" aria-label="The next one" disabled={on === shown.length - 1} onClick={() => bring(on + 1)}>→</button>
      </div>
    </section>
  )
}
