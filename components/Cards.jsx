/** The site's system cards on a page (a `cards` block): one card and what it says, a list of them, or a
 *  drawing of several, which opens over the whole window in mndmap's player. The cards are the site's
 *  own (`public/system.json`, written by scripts/system.js), so a page only names them. */
import { useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { drawn, find_card, front, ID_HUES, key, short, STATUS_ICON } from './cardface.mjs'
import system from '../public/system.json'

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''
const at = page => `${BASE}/${page}`
const card_at = id => system.cards.find(c => c.id === id)


function inked(ink) {
  /** A card's colour, as the property its marks are drawn in. */
  if (!ink) return undefined
  return { '--card-id': 'hue' in ink ? `oklch(var(--mnd-id-l) .14 ${ink.hue})` : `var(--mnd-id-${ink.colour}, oklch(.62 .14 ${ID_HUES[ink.colour - 1]}))` }
}

function Glyph({ icon, title }) {
  return <svg className="site-card-icon" viewBox="0 0 24 24" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
    {title && <title>{title}</title>}<g dangerouslySetInnerHTML={{ __html: drawn(icon) }} /></svg>
}

// What the look (`show` in look.yaml) lets a card's face say under its name
const shows = what => !system.show || system.show.includes(what)

function Marks({ card, all = false }) {
  /** Its status and type, the line under its name. */
  const [status, type] = [(all || shows('status')) && card.status, (all || shows('type')) && card.type]
  return (status || type) ? <p className="site-card-marks">{status && <Glyph icon={STATUS_ICON[status]} title={status} />}{type}</p> : null
}

function Tags({ tags }) {
  const ink = tag => inked(system.tags.find(r => key(r.name) === key(tag))?.ink) ?? { '--card-id': 'initial' }
  return tags.length > 0 && <p className="site-card-tags">{tags.map(t => <i key={t} style={ink(t)}>{t}</i>)}</p>
}


// ── One card ──

function Items({ title, items }) {
  return items.length > 0 && <div><dt>{title}</dt><dd><ul>{items.map(x => <li key={x}>{x}</li>)}</ul></dd></div>
}

function Works({ card }) {
  /** The cards it works with, and what passes between them. */
  const lines = system.lines.filter(l => l.from === card.id || l.to === card.id)
  return lines.length > 0 && <div className="site-card-wide"><dt>Works with</dt><dd><ul className="site-card-lines">{lines.map(l => {
    const out = l.from === card.id
    const other = card_at(out ? l.to : l.from)
    const said = l.kind === 'mention' ? (out ? 'is named here' : 'names it') : l.kind === 'data' ? `${out ? 'gets' : 'gives'} ${short(l.label)}`
      : l.label && !out ? `${short(l.label)} it` : short(l.label)
    const name = other.page ? <a href={at(other.page)}>{other.name}</a> : <b>{other.name}</b>
    return <li key={`${l.from}>${l.to}`} style={inked(other.ink)}><Glyph icon={other.icon} /><span>{l.kind === 'said' && out ? <>{said} {name}</> : <>{name} {said}</>}</span></li>
  })}</ul></dd></div>
}

function One({ card, tags = true }) {
  const holder = card.parent && card_at(card.parent)
  const web = url => /^(https?:\/\/|\/(?!\/))/.test(url ?? '')
  const says = card.purpose || card.inputs.length || card.outputs.length || card.maintains.length || card.facts.length || system.lines.some(l => l.from === card.id || l.to === card.id)
  return <section className="site-card" style={inked(card.ink)} aria-label={card.name}>
    <header><div><Marks card={card} all /><p className="site-card-said">{card.description}</p>{tags && <Tags tags={card.tags} />}</div><Glyph icon={card.icon} /></header>
    {says && <dl>
      {card.purpose && <div className="site-card-wide"><dt>Purpose</dt><dd>{card.purpose}</dd></div>}
      <Items title="Goes in" items={card.inputs} /><Items title="Comes out" items={card.outputs} /><Items title="Maintains" items={card.maintains} />
      {card.facts.map(f => <div key={f.name}><dt>{f.name}</dt><dd>{f.value}</dd></div>)}
      <Works card={card} />
    </dl>}
    <p className="site-card-links">
      {holder && <a href={at(holder.page)}>Part of {holder.name}</a>}
      <a href={`${at(system.explorer)}#${card.id}`}>Show it among the cards</a>
      {web(card.url) && <a href={card.url}>Open its site</a>}
      {web(card.repo) && <a href={card.repo}>See its source</a>}
    </p>
  </section>
}


// ── Several ──

function List({ cards }) {
  /** Links to their pages, all alike: a name, a type and a line. The rest is on the page. */
  return <ul className="site-cards">{cards.map(c => <li key={c.id} style={inked(c.ink)}>
    <header><div><a href={c.page && at(c.page)}>{c.name}</a><Marks card={c} /></div><Glyph icon={c.icon} /></header>
    {shows('description') && <p>{c.description}</p>}
  </li>)}</ul>
}

// The player is fetched when it is first opened
const Window = dynamic(() => import('./CardsWindow'), { ssr: false })

function useWindow(shown) {
  /** What opens the window, and the window; closed, the focus goes back. */
  const [open, setOpen] = useState(false)
  const opener = useRef(null)
  const close = () => { setOpen(false); requestAnimationFrame(() => opener.current?.focus({ preventScroll: true })) }
  return [{ ref: opener, type: 'button', 'aria-haspopup': 'dialog', onClick: () => setOpen(true) }, open && <Window shown={shown} system={system} onClose={close} />]
}

function Open() {
  /** The two ways in: the diagram to move around in, and the deck. */
  return <div className="site-cards-open">
    <a href={at(system.explorer)}><Glyph icon="about_graph" />Explore the cards</a>
    <a href={at(system.present)}><Glyph icon="about_slides" />Present it</a>
  </div>
}

function Relations({ cards }) {
  /** What the lines of a drawing mean, for those it has. */
  const on = cards && new Set(cards.map(n => find_card(system, String(n)).id))
  const drawn = system.lines.filter(l => !on || on.has(l.from) && on.has(l.to))
  const rows = system.legend.filter(r => r.line && drawn.some(l => l.type === r.line || l.types?.includes(r.line)))
  return rows.length > 0 && <dl className="site-cards-key">{rows.map(r => <div key={r.name} style={inked(r.ink)}><dt>{r.name}</dt>{r.text && <dd>{r.text}</dd>}</div>)}</dl>
}

function Drawing({ drawn, ...shown }) {
  /** Drawn when the site is built (scripts/system.js), and opened in the player. */
  const [opener, window] = useWindow(shown)
  const { title, text } = shown
  return <figure className="site-cards-drawn" data-media="diagram" data-title={title ?? system.title}>
    <button {...opener} aria-label={`Open the drawing: ${title ?? system.title}`}><span dangerouslySetInnerHTML={{ __html: drawn }} /></button>
    {text && <figcaption>{text}</figcaption>}
    {shown.show === 'links' && <Relations cards={shown.cards} />}
    {window}
  </figure>
}


function Shown(item) {
  const { show, card, cards, tags } = item
  if (card) return <One card={find_card(system, String(card))} tags={tags} />
  if (show === 'open') return <Open />
  if (show === 'list') return <List cards={cards?.map(n => find_card(system, String(n))) ?? system.cards.filter(c => c.parent === front(system) && !c.outside)} />
  return <Drawing {...item} />
}

export default function Cards({ items }) {
  return items.map((item, i) => <Shown key={i} {...item} />)
}
