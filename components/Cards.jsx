/** The site's system cards on a page (a `cards` block): one card and what it says, a list of them, or a
 *  drawing of several, which leads to the same place in what explores them. The cards are the site's
 *  own (`public/system.json`, written by scripts/system.js), so a page only names them. */
import { drawn, find_card, front, ID_HUES, key, short, STATUS_ICON } from './cardface.mjs'
import system from '../public/system.json'

const web = url => /^(https?:\/\/|\/(?!\/))/.test(url ?? '')
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''
const at = page => /^https?:/.test(page) ? page : `${BASE}/${page.replace(/^\.\//, '')}`
// Where a card is told of: the page that stands for it, its own website, else its place in the diagram
const home = card => card.page ? at(card.page) : web(card.url) ? card.url : `${at(system.explorer)}#${card.id}`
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
  /** Its type, the line under its name, and its status where the look asks for it. */
  const [status, type] = [shows('status') && card.status, (all || shows('type')) && card.type]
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

function Related({ card }) {
  /** The cards it is joined to, and what passes between them. */
  const lines = system.lines.filter(l => l.from === card.id || l.to === card.id)
  return lines.length > 0 && <div className="site-card-wide"><dt>Related</dt><dd><ul className="site-card-lines">{lines.map(l => {
    const out = l.from === card.id
    const other = card_at(out ? l.to : l.from)
    const said = l.kind === 'mention' ? (out ? 'is named here' : 'names it') : l.kind === 'data' ? `${out ? 'gets' : 'gives'} ${short(l.label)}`
      : l.label && !out ? `${short(l.label)} it` : short(l.label)
    const name = other.outside ? <b>{other.name}</b> : <a href={home(other)}>{other.name}</a>
    return <li key={`${l.from}>${l.to}`} style={inked(other.ink)}><Glyph icon={other.icon} /><span>{l.kind === 'said' && out ? <>{said} {name}</> : <>{name} {said}</>}</span></li>
  })}</ul></dd></div>
}

function One({ card, tags = true }) {
  const holder = card.parent && card_at(card.parent)
  const says = card.purpose || card.inputs.length || card.outputs.length || card.maintains.length || card.facts.length || system.lines.some(l => l.from === card.id || l.to === card.id)
  return <section className="site-card" style={inked(card.ink)} aria-label={card.name}>
    <header><div><Marks card={card} all /><p className="site-card-said">{card.description}</p>{tags && <Tags tags={card.tags} />}</div><Glyph icon={card.icon} /></header>
    {says && <dl>
      {card.purpose && <div className="site-card-wide"><dt>Purpose</dt><dd>{card.purpose}</dd></div>}
      <Items title="Inputs" items={card.inputs} /><Items title="Outputs" items={card.outputs} /><Items title="Maintains" items={card.maintains} />
      {card.facts.map(f => <div key={f.name}><dt>{f.name}</dt><dd>{f.value}</dd></div>)}
      <Related card={card} />
    </dl>}
    <p className="site-card-links">
      {holder && <a href={home(holder)}>Part of {holder.name}</a>}
      <a href={`${at(system.explorer)}#${card.id}`}>Diagram</a>
      {web(card.url) && <a href={card.url}>Website</a>}
      {web(card.repo) && <a href={card.repo}>Source code</a>}
    </p>
  </section>
}


// ── Several ──

function List({ cards }) {
  /** Links to their pages, all alike: a name, a type and a line. The rest is on the page. */
  return <ul className="site-cards">{cards.map(c => <li key={c.id} style={inked(c.ink)}>
    <header><div><a href={c.outside ? undefined : home(c)}>{c.name}</a><Marks card={c} /></div><Glyph icon={c.icon} /></header>
    {shows('description') && <p>{c.description}</p>}
  </li>)}</ul>
}

function Relations({ cards }) {
  /** What the lines of a drawing mean, for those it has. */
  const on = cards && new Set(cards.map(n => find_card(system, String(n)).id))
  const drawn = system.lines.filter(l => !on || on.has(l.from) && on.has(l.to))
  const rows = system.legend.filter(r => r.line && drawn.some(l => l.type === r.line || l.types?.includes(r.line)))
  return rows.length > 0 && <dl className="site-cards-key">{rows.map(r => <div key={r.name} style={inked(r.ink)}><dt>{r.name}</dt>{r.text && <dd>{r.text}</dd>}</div>)}</dl>
}

function Drawing({ drawn, at: place, show, cards, text, title = system.title }) {
  /** Drawn when the site is built (scripts/system.js). Pressed, it opens to move around in. */
  return <figure className="site-cards-drawn" data-media="diagram" data-title={title}>
    <a href={at(system.explorer) + place} aria-label={`Explore: ${title}`}>
      <span dangerouslySetInnerHTML={{ __html: drawn }} /><small><Glyph icon="about_graph" />Explore</small></a>
    {text && <figcaption>{text}</figcaption>}
    {show === 'links' && <Relations cards={cards} />}
  </figure>
}


function Shown(item) {
  const { show, card, cards, tags } = item
  if (card) return <One card={find_card(system, String(card))} tags={tags} />
  if (show === 'list') return <List cards={cards?.map(n => find_card(system, String(n))) ?? system.cards.filter(c => c.parent === front(system) && !c.outside)} />
  return <Drawing {...item} />
}

export default function Cards({ items }) {
  return items.map((item, i) => <Shown key={i} {...item} />)
}
