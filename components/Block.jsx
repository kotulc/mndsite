/** A block of the sidebar, in the suite's look (`mndmap/theme.css`, `.mnd-block`): it folds, and one folded stays so on
 *  every page. The explorer's side panel (mndflow) keeps the same list, so the two agree. */
import { useEffect, useState } from 'react'
import { drawn } from './cardface.mjs'

const KEPT = 'mnd.folded'

function folded() {
  try { const got = JSON.parse(localStorage.getItem(KEPT) ?? '[]'); return Array.isArray(got) ? got : [] }
  catch { return [] }
}

function keep(name, open) {
  const others = folded().filter(n => n !== name)
  try { localStorage.setItem(KEPT, JSON.stringify(open ? others : [...others, name])) }
  catch { /* only not kept */ }
}

export function Icon({ name }) {
  /** One of the suite's icons, by its name in `@mnd/glyphs`. */
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: drawn(name) }} />
}


export default function Block({ name, count, children }) {
  // Open as built, then as this reader left it
  const [open, setOpen] = useState(true)
  useEffect(() => setOpen(!folded().includes(name)), [name])
  return (
    <details className="mnd-block" open={open}>
      <summary onClick={event => { event.preventDefault(); keep(name, !open); setOpen(!open) }}>
        <span className="mnd-block-name">{name}</span>{count !== undefined && <span className="mnd-count">{count}</span>}
      </summary>
      {children}
    </details>
  )
}
