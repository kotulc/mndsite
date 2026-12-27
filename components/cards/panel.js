/**
 * The deck's narration: the card in focus in brief, beside the stage. Its trail up to the site
 * and place in it, its header (labels, date, reading time) and an excerpt; its pages and sections
 * (in reading order, each with an excerpt) and the cards related to it; then the steps before and
 * after it in reading order, with its page between. Every card named in it moves the focus there;
 * the full text stays on the page.
 */
import { legend_rows } from '../colormap'
import { bare, beside, esc, excerpt, gist, kind, ruled, tally, tint } from './blocks'


// The text each panel is turning to, so a turn overtaken by a newer one leaves the panel to it
const turning = new WeakMap()

// The most an excerpt says, in characters, cut at a word
const BRIEF = 280


export function panel(deck, id, shown = l => ({ text: l.term })) {
  /** The panel's text for `id`, its labels as `shown` gives them (`{ text, href, cls, colour }`, or
   *  null to leave one out); cards linking to it are listed with those it links to; and, with a
   *  colormap, the legend of the colours the site's cards wear. */
  const card = deck.cards[id]
  const go = (to, text = deck.cards[to].title) => `<button class="cards-go" data-card="${to}">${esc(text)}</button>`

  const trail = []
  for (let up = card.parent; up; up = deck.cards[up].parent) trail.unshift(go(up, up === deck.root ? deck.title : undefined))
  const coming = Object.values(deck.cards).flatMap(c => c.to.filter(t => t.id === id).map(t => ({ id: c.id, label: t.label })))
  // A link's text is shown only where it says more than the name of the card it points to
  const row = (arrow, other, label, target) =>
    `<li><span class="cards-arrow">${arrow}</span>${go(other)}`
    + (label.toLowerCase() === deck.cards[target].title.toLowerCase() ? '' : `<span class="cards-quiet-text">${esc(label)}</span>`)
    + '</li>'
  const out = card.to.map(t => row('→', t.id, t.label, t.id))
  const into = coming.map(t => row('←', t.id, t.label, id))
  const prev = beside(deck, id, -1)
  const next = beside(deck, id, 1)

  // What a page's header says under its title
  const header = () => {
    const { labels = [], date, minutes } = card.head ?? {}
    const chips = labels.map(shown).filter(l => l !== null).map(({ text, href, cls = '', colour }) => {
      const [open, close] = href ? [`a href="${esc(href)}"`, 'a'] : ['span', 'span']
      const mapped = colour ? ` chip-mapped" style="--chip-map:${esc(colour)}` : ''
      return `<${open} class="mnd-chip cards-label ${cls}${mapped}">${esc(text)}</${close}>`
    })
    const when = date && new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })
    const line = [when, minutes && `${minutes} min read`].filter(Boolean).join(' · ')
    return (chips.length ? `<div class="cards-labels">${chips.join('')}</div>` : '') + (line ? `<div class="cards-when">${line}</div>` : '')
  }

  // A page or section: its name and excerpt; a folder's pages are listed under it in turn
  const entry = k => {
    const pages = deck.cards[k].kids.filter(c => kind(c) === 'page')
    const said = bare(deck, k) ? '' : excerpt(deck, k)
    return `<li><div class="cards-entry" data-card="${k}"><div>${go(k)}${said ? `<p>${said}</p>` : ''}</div></div>`
      + (pages.length ? `<ul class="cards-list cards-h${tint(deck.cards[k].hue)}">${pages.map(entry).join('')}</ul>` : '') + '</li>'
  }

  // Pages and sections apart: a folder with a page of its own holds both
  const group = (of, name) => {
    const kids = card.kids.filter(k => kind(k) === of)
    return kids.length ? `<h3>${name}</h3><ul class="cards-list">${kids.map(entry).join('')}</ul>` : ''
  }
  // Where it is: a page among all the site's, a section among its peers; a folder, in neither
  const mine = kind(id)
  const peers = mine === 'page' ? deck.order.filter(c => deck.hrefs[c] !== undefined)
    : deck.cards[card.parent].kids.filter(k => kind(k) === mine)
  const place = card.parent && peers.includes(id) ? `${mine} ${peers.indexOf(id) + 1} of ${peers.length}` : ''

  // The card's own text, cut short at a word
  const text = gist(deck, id)
  const lead = text.length > BRIEF ? `${text.slice(0, text.lastIndexOf(' ', BRIEF))} …` : text

  // What the cards' colours mean: never a colour without its name
  const rows = key_rows(deck)
  const legend = rows.length ? `<h3>Colours</h3>${legend_list(rows, 'cards-legend')}` : ''

  const crumbs = [trail.join('<span class="cards-sep">/</span>') || tally(deck, id), place].filter(Boolean)
  return `<nav class="cards-crumbs">${crumbs.join('<span class="cards-sep">·</span>')}</nav>`
    + '<div class="cards-told">'
    + `<h2 class="cards-heading cards-h${tint(card.hue)}">${esc(card.title)}</h2>`
    + header() + (lead ? `<p class="cards-lead">${lead}</p>` : '')
    + group('page', 'Pages') + group('section', 'Sections')
    + (out.length || into.length ? `<h3>Related</h3><ul class="cards-rel">${[...out, ...into].join('')}</ul>` : '')
    + legend + '</div><nav class="cards-steps" aria-label="Reading order">'
    + `<button class="cards-step" data-card="${prev ?? ''}" ${prev ? '' : 'disabled'} aria-label="Previous card">←</button>`
    + reading(deck, id)
    + `<button class="cards-step" data-card="${next ?? ''}" ${next ? '' : 'disabled'} aria-label="Next card">→</button></nav>`
}


export function key_rows(deck) {
  /** The colormap's legend for the rules the site's pages use; none without a colormap. */
  return legend_rows([...ruled(deck).values()])
}


export function legend_list(rows, cls) {
  /** A legend: a swatch and a name a row. */
  return `<ul class="mm-legend ${cls}">` + rows.map(r =>
    `<li><span class="mm-swatch" style="background:${esc(r.css)}"></span>${esc(r.name)}</li>`).join('') + '</ul>'
}


export function key(rows) {
  /** The stage's Key, as the player's: a pill beside the scene's ×, opening the legend under it. */
  return `<details class="mm-key cards-key"><summary title="What the colours mean">Key</summary>${legend_list(rows, '')}</details>`
}


export function reading(deck, id) {
  /** The link to where a card is in the site's pages; none for a folder without a page. */
  const [url, anchor] = id.split('#')
  const page = deck.hrefs[url]
  return page === undefined ? '' : `<a class="cards-read" href="${page}${anchor ? `#${anchor}` : ''}"`
    + ` data-read="${esc(id)}">Read the page ↗</a>`
}


export async function turn(host, html, forward, reduce) {
  /** Swap the panel's text, the old sliding out and the new in, the way the reader moved. */
  turning.set(host, html)
  const view = host.querySelector('.cards-told')
  const shift = forward ? 14 : -14
  if (view && !reduce) {
    await view.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-shift}px)` }],
      { duration: 130, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => undefined)
  }
  if (turning.get(host) !== html) return
  host.innerHTML = html
  host.scrollTop = 0
  if (reduce) return
  host.querySelector('.cards-told')?.animate(
    [{ opacity: 0, transform: `translateX(${shift}px)` }, { opacity: 1, transform: 'none' }],
    { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' })
}
