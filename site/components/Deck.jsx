/**
 * An mndmap deck played in a page: a YAML deck, or a Markdown page (`.md`) whose `##` sections
 * are its slides. Sized by `site-deck`; its Present button opens it over the whole window.
 */
import { useEffect, useState } from 'react'
import { gather, placed, Player, Problems, read, readPage } from 'mndmap'
import 'mndmap/style.css'

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''


export default function Deck({ src, start }) {
  const [shown, setShown] = useState(null)

  // Load and read the deck in the browser; a bad deck shows its problems instead
  useEffect(() => {
    fetch(BASE + src).then(r => r.text()).then(async text => {
      try {
        const base = new URL(BASE + src, window.location.href).href
        const deck = src.endsWith('.md') ? readPage(text, await gather(text, base)) : read(text)
        setShown({ deck: placed(deck, base, BASE) })
      } catch (e) {
        setShown({ problems: e.problems ?? [e.message] })
      }
    })
  }, [src])

  return (
    <div className="site-deck">
      {shown?.deck && <Player deck={shown.deck} start={start} embed />}
      {shown?.problems && <Problems problems={shown.problems} />}
    </div>
  )
}
