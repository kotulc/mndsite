/**
 * The site's deck (`public/cards.json`, written by `scripts/cards.mjs`) as the cards view reads it.
 *
 * A card: `{ id, title, summary, body, face, depth, parent, kids, to, hue, head }`. Its summary
 * (one-line meaning) and body (detail) are HTML, its face is what it says in a line. A deck:
 * `{ title, root, cards, order, hrefs }`, `hrefs` holding each page's address by url.
 */


import siteConfig from '../../site.config'
import { colormap_facet, paint_css, rule_of } from '../colormap'


// Identity hues for top-level folders, in turn; past eight they repeat
export const HUES = 8


export function esc(text) {
  /** Text made safe for markup and attributes. */
  return String(text).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`)
}


export function stage(list) {
  /** The deck's stage and narration panel, empty until the deck draws them, the switch to the
   *  pages' listing at `list`, and the line that tells a screen reader the card picked. */
  return '<div class="cards-deck"><div class="cards-viewport mm-motion"><div class="cards-world"><div class="mm-cards"></div></div>'
    + `<nav class="view-switch" aria-label="View"><a href="${list}">List</a><span aria-current="true">Cards</span></nav>`
    + '<div class="cards-hint">← ↑ ↓ → pick · Enter open · Esc out · Home overview · Space next</div></div>'
    + '<aside class="cards-panel" aria-label="Card"></aside><div class="cards-status" role="status"></div></div>'
}


export function kind(id) {
  /** What a card is: a page (or folder), or a section. */
  return id.includes('#') ? 'section' : 'page'
}


export function described(deck, id) {
  /** Does a card have a description, beyond its opening words? */
  const { face, summary } = deck.cards[id]
  return face !== '' && face !== summary.replace(/<[^>]+>/g, '').trim()
}


export function excerpt(deck, id) {
  /** A card's text in brief, for a list to cut where its room ends: its gist, else its parts' names. */
  return gist(deck, id) || deck.cards[id].kids.map(k => esc(deck.cards[k].title)).join(' · ')
}


export function gist(deck, id) {
  /** A card's own text as one run: its description when it has one, else its meaning and detail,
   *  leaving out code, tables and figures; empty when it has none. */
  const { face, summary, body } = deck.cards[id]
  if (described(deck, id)) return face
  // Each block ends as a sentence, since they run on as one
  return `${summary} ${body}`.replace(/<(pre|table|svg)\b[\s\S]*?<\/\1>/g, ' ')
    .replace(/([\w)])((?:<[^>]+>)*<\/(?:p|li|h\d)>)/g, '$1.$2').replace(/<\/(p|li|h\d)>/g, ' ')
    .replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
}


export function tally(deck, id) {
  /** How much a card holds, in words: every page under it, and its sections (`2 pages · 3 sections`). */
  const of = (card, what) => deck.cards[card].kids.filter(k => kind(k) === what)
  const under = card => of(card, 'page').reduce((n, k) => n + (bare(deck, k) ? 0 : 1) + under(k), 0)
  const [pages, sections] = [under(id), of(id, 'section').length]
  return [pages && `${pages} page${pages > 1 ? 's' : ''}`, sections && `${sections} section${sections > 1 ? 's' : ''}`]
    .filter(Boolean).join(' · ')
}


export function bare(deck, id) {
  /** Is a card only what holds others: a folder (or the site) with no page of its own? */
  return kind(id) === 'page' && deck.hrefs[id] === undefined
}


export function beside(deck, id, by) {
  /** The card before (-1) or after (1) `id` in reading order, of those with something to tell. */
  let at = deck.order.indexOf(id) + by
  while (deck.order[at] !== undefined && bare(deck, deck.order[at])) at += by
  return deck.order[at]
}


const rules = new WeakMap()

export function ruled(deck) {
  /** The colormap rule each page takes, by its id: from its labels of the colormap's facet, else
   *  its folder; none without a colormap. */
  if (!rules.has(deck)) {
    const keys = colormap_facet ? siteConfig.frontmatter.facets[colormap_facet]?.key ?? [] : []
    const pages = colormap_facet ? Object.values(deck.cards).filter(c => kind(c.id) === 'page') : []
    rules.set(deck, new Map(pages.map(c => {
      const labels = (c.head?.labels ?? []).filter(l => keys.includes(l.key)).map(l => l.term)
      const folder = (c.kids.some(k => kind(k) === 'page') ? c.id : c.parent ?? '').replace(/^\/+/, '')
      return [c.id, rule_of({ labels, folder })]
    }).filter(([, hit]) => hit)))
  }
  return rules.get(deck)
}


export function tree(deck) {
  /** The deck as mndmap's card tree (`table`): each card's words its description, meaning and
   *  detail, and how much it holds. Its colour is its page's colormap rule (a section wears its
   *  page's), else its folder's identity hue. */
  const page = id => id.split('#')[0]
  const colour = card => {
    const hit = ruled(deck).get(page(card.id))
    return hit ? paint_css(hit.paint) : card.hue ? `var(--mnd-id-${tint(card.hue)})` : undefined
  }
  const entry = card => ({
    id: card.id, title: card.title, parent: card.parent ?? undefined, kids: card.kids,
    said: (described(deck, card.id) ? `<p>${card.face}</p>` : '') + card.summary + card.body,
    tally: tally(deck, card.id),
    colour: colour(card),
  })
  return { root: deck.root, entries: new Map(Object.values(deck.cards).map(c => [c.id, entry(c)])) }
}


export function tint(hue) {
  /** A hue's class number (`.cards-h1`…): the identity hues in turn, 0 for none. */
  return hue ? (hue - 1) % HUES + 1 : 0
}
