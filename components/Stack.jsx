/** Decks and folders of pages, each closed as a pile of cards that opens over the whole window in
 *  mndmap's player (a `stack` block). A folder is shown first as its pages, then each page as its sections. */
import { useEffect, useState } from 'react'
import { gather, placed, Problems, read, readPage, Stack as Pile } from 'mndmap'
import 'mndmap/style.css'
import { page_items } from './Stage'

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''
const MOST = 9
const words = html => (html || '').replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()


export function pages_deck(pages, title, text, cards = {}) {
  /** A folder's pages as a deck, from the cards view's index. Many pages or sections take several slides. */
  const slides = (name, line, nodes) => Array.from({ length: Math.ceil(nodes.length / MOST) }, (_, i) =>
    ({ title: name, text: line, layout: 'grid', nodes: nodes.slice(i * MOST, (i + 1) * MOST) }))
  const node = (id, label, body) => ({ id, label, ...(body && { body }) })
  return read(JSON.stringify({ title, slides: [
    ...slides(title, text || '', pages.map((p, i) => node(`p${i}`, p.title, p.text))),
    ...pages.flatMap((p, i) => {
      const card = cards[p.url.replace(/\/$/, '')]
      const parts = (card?.kids ?? []).filter(k => k.includes('#')).map(k => cards[k]).filter(Boolean)
      return slides(p.title, p.text || '', parts.map((c, n) => node(`p${i}s${n}`, c.title, words(c.summary))))
    }),
  ] }))
}


async function load({ deck, pages, title, text }) {
  if (deck) {
    const url = BASE + deck
    const answer = await fetch(url)
    if (!answer.ok) throw new Error(`${deck}: not found`)
    const said = await answer.text()
    const base = new URL(url, window.location.href).href
    const told = deck.endsWith('.md') ? readPage(said, await gather(said, base)) : read(said)
    return { deck: placed(told, base, BASE), unit: 'slides' }
  }
  const held = page_items(pages)
  if (!held.length) throw new Error(`${pages}: no pages there`)
  const cards = await fetch(`${BASE}/cards.json`).then(r => r.ok ? r.json() : {}).catch(() => ({}))
  return { deck: pages_deck(held, title ?? pages.replace(/^\/|\/$/g, ''), text, cards.cards), unit: 'pages', count: held.length }
}


function One(item) {
  const [got, setGot] = useState()
  useEffect(() => { load(item).then(setGot).catch(e => setGot({ problems: e.problems ?? [e.message] })) }, [])
  if (got?.problems) return <Problems problems={got.problems} />
  if (!got) return <div className="site-stack-wait" aria-busy="true">{item.title}</div>
  return <Pile {...got} deck={{ ...got.deck, title: item.title ?? got.deck.title }} text={item.text} start={item.start}
    cover={item.cover && BASE + item.cover} />
}


export default function Stack({ items }) {
  return <div className="site-stacks">{items.map((item, i) => <One key={i} {...item} />)}</div>
}
