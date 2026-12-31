/** What a page shows besides words, listed in the sidebar: its presentations, diagrams, pictures, recordings and files.
 *  Read from the page as it stands, so whatever draws one is found; a row brings its own into view, and a
 *  presentation's plays it. */
import { useEffect, useState } from 'react'
import Block, { Icon } from './Block'

const FILE = /\.(pdf|zip|csv|tsv|json|ya?ml|xlsx?|docx?|pptx?|txt|ipynb)$/i
// Each kind by what holds it; `data-media` on a component's own element names one outright
const KINDS = [
  ['presentation', '[data-media="presentation"], .site-deck, .site-stacks > *'],
  ['diagram', '[data-media="diagram"], .mermaid, .inline-svg'],
  ['video', 'video, iframe[src*="youtube"], iframe[src*="vimeo"]'],
  ['audio', 'audio'],
  ['image', 'img[alt]:not([alt=""])'],
]
const USUAL = { presentation: 'Slides', diagram: 'Diagram', video: 'Video', audio: 'Audio', image: 'Image' }
const ICONS = { presentation: 'about_slides', diagram: 'about_graph', video: 'play', audio: 'play', image: 'content_image' }
const MOST = 12
// This list's own rows are in the page too, on a narrow screen
const OWN = '.page-contents-panel'


export function media_in(main) {
  /** The page's media in reading order: `{ kind, name, at }`, and `href` for a file. */
  const found = new Map()
  for (const [kind, where] of KINDS) for (const at of main.querySelectorAll(where)) {
    // A picture inside a deck or a drawing is part of it
    if ([...found.keys()].some(had => had.contains(at)) || at.closest(`${OWN}, .site-stage, .site-grid, .site-cards, .site-network-card`)) continue
    const heading = at.querySelector?.('.mm-stack-title, h2, h3, svg > title')?.textContent
    found.set(at, { kind, at, name: (at.dataset.title || at.getAttribute('alt') || at.getAttribute('title') || heading || USUAL[kind]).trim() })
  }
  for (const at of main.querySelectorAll('a[href]')) {
    const href = at.getAttribute('href').replace(/[?#].*$/, '')
    if (FILE.test(href) && !at.closest(OWN)) found.set(at, { kind: 'file', at, href: at.href, name: at.textContent.trim() || href.split('/').at(-1) })
  }
  return [...found.values()].sort((a, b) => a.at.compareDocumentPosition(b.at) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1).slice(0, MOST)
}


function show({ kind, at }) {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  at.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' })
  at.classList.add('site-pointed')
  setTimeout(() => at.classList.remove('site-pointed'), 1600)
  if (kind === 'presentation') at.querySelector('button')?.click()
}


export default function PageMedia({ url }) {
  const [found, setFound] = useState([])
  useEffect(() => {
    const main = document.querySelector('.nextra-content > main')
    if (!main) return
    const read = () => setFound(had => {
      const now = media_in(main)
      // The same rows again are no change to draw
      return now.length === had.length && now.every((m, i) => m.at === had[i].at && m.name === had[i].name) ? had : now
    })
    read()
    // A deck names itself once it has loaded
    let wait
    const watch = new MutationObserver(() => { clearTimeout(wait); wait = setTimeout(read, 200) })
    watch.observe(main, { childList: true, subtree: true })
    return () => { clearTimeout(wait); watch.disconnect() }
  }, [url])

  if (!found.length) return null
  return <Block name="Media" count={found.length}><ul className="mnd-rows side-lines">{found.map((m, i) => {
    const kind = m.href ? new URL(m.href).pathname.split('.').at(-1).toUpperCase() : USUAL[m.kind]
    // A thing with no name of its own goes by its kind, said once
    const said = <><Icon name={m.href ? 'data_file' : ICONS[m.kind]} /><span>{m.name}</span>{m.name !== kind && <span className="mnd-count">{kind}</span>}</>
    return <li key={i}>{m.href ? <a href={m.href} title={m.name}>{said}</a>
      : <button type="button" title={m.kind === 'presentation' ? `Play ${m.name}` : m.name} onClick={() => show(m)}>{said}</button>}</li>
  })}</ul></Block>
}
