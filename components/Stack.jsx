/** Decks and folders of pages, each closed as a pile of cards that opens over the whole window in
 *  mndmap's player (a `stack` block). A folder is shown first as its pages, then each page as its sections. */
import { useEffect, useState } from 'react'
import { gather, placed, Problems, read, readPage, Stack as Pile } from 'mndmap'
import 'mndmap/style.css'
import { pages_deck, sections_index } from './pagesDeck'
import { page_items } from './Stage'

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''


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
  return { deck: pages_deck(held, title ?? pages.replace(/^\/|\/$/g, ''), text, await sections_index()), unit: 'pages', count: held.length }
}


function One(item) {
  const [got, setGot] = useState()
  useEffect(() => { load(item).then(setGot).catch(e => setGot({ problems: e.problems ?? [e.message] })) }, [])
  if (got?.problems) return <Problems problems={got.problems} />
  if (!got) return <div className="site-stack-wait" aria-busy="true">{item.title}</div>
  return <Pile {...got} deck={{ ...got.deck, title: item.title ?? got.deck.title }} text={item.text} start={item.start} open={item.open}
    cover={item.cover && BASE + item.cover} />
}


export default function Stack({ items }) {
  // An address may ask for the first at once (`?present`): what a card in a diagram opens
  const asked = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('present')
  return <div className="site-stacks">{items.map((item, i) => <One key={i} {...item} open={asked && !i} />)}</div>
}
