/**
 * The site's system cards (docs/advanced/specifications/system-cards.md): read from the folder, or the pages,
 * the `cards` setting names, published whole as `system.json`, and drawn where a page asks for them (a `cards`
 * block). They make no pages. The cards themselves are read by the suite's one reader, `scripts/cards.js`.
 */
const fs   = require('fs')
const path = require('path')
const { find_card, is_card_file, no_card, noted, read_system } = require('./cards')

const DATA = 'system.json'
// The site's pages as the same kind of file, for the explorer's map
const PAGES = 'pages.json'
const READER = '_reader'

const SHOWS = ['list', 'flow', 'links', 'grid', 'cards', 'steps', 'layers', 'numbers', 'compare', 'matrix', 'profile', 'board', 'cycle', 'around', 'map']
const posix = file => file.split(path.sep).join('/')


function files_in(place) {
  /** The files at a place, a folder or one page, named as its messages will name them. */
  const stat = fs.statSync(place, { throwIfNoEntry: false })
  if (!stat) throw new Error(`mndsite.yaml: 'cards' names ${place}, which is not there`)
  if (stat.isFile()) return [{ name: path.basename(place), file: place }]
  return fs.readdirSync(place, { recursive: true }).map(posix).filter(name => !/(^|\/)(node_modules|\.)/.test(name))
    .map(name => ({ name, file: path.join(place, name) })).filter(f => fs.statSync(f.file).isFile())
}


function read_site_system(config, claims = []) {
  /** The site's cards as one system; null when it has none. `claims` are the pages of the site that stand for a card
   *  (`card: mndmap` in their frontmatter). Cards that cannot be published stop the build, each problem on its line. */
  const { cards } = config
  if (!cards) return null
  const files = cards.from.flatMap(files_in)
  const text = f => fs.readFileSync(f.file, 'utf8').replace(/\r\n?/g, '\n')
  const system = read_system(files.filter(f => is_card_file(f.name)).map(f => ({ name: f.name, text: text(f) })),
    { title: cards.title || config.title, description: cards.description || config.description })
  // A `cards` folder nobody named, holding something else, is not ours
  if (cards.found && !system.cards.length) return null
  const wrong = system.notes.filter(n => n.level === 'error')
  if (wrong.length) throw new Error(`The cards need a change before they can be published:\n${wrong.map(n => `  ${noted(n)}`).join('\n')}`)

  const pages = new Map(claims.map(({ card, url }) => {
    const found = find_card(system, card)
    if (!found) throw new Error(`${url}: 'card' names a card the site does not have: ${no_card(system, card)}`)
    return [found.id, url === '/' ? './' : `${url.slice(1)}/`]
  }))
  // The page of the site's own that explores them has its address once it is written (scripts/ingest.js)
  return { system: placed(system, pages, config.network, cards.explorer), advice: system.notes.map(noted) }
}


function placed(system, pages, network, explorer) {
  /** Each card with the page that stands for it: its own, or that of the card it is part of. Most have none. */
  const by = new Map(system.cards.map(c => [c.id, c]))
  const page = c => c && (pages.get(c.id) ?? page(by.get(c.parent)))
  const reader = `${READER}/index.html${network ? `?hub=${encodeURIComponent(network)}` : ''}`
  return { ...system, notes: [], reader, ...(explorer && { explorer: explorer === '/' ? './' : explorer.replace(/^\//, '') }),
    cards: system.cards.map(c => ({ ...c, ...(page(c) && { page: page(c) }) })) }
}


// How large a drawing's words are on a page, at most, of the size they are drawn at
const SCALE = .72

function sized(svg) {
  /** No drawing is shown so large that its words outgrow another's. */
  return svg.replace(/^<svg\b([^>]*?) width="(\d+)"/, (_, before, width) => `<svg${before} width="${Math.round(width * SCALE)}"`)
}

function prepare_shown(found, mndmap, seen) {
  /** For a page's `cards` blocks: each item checked against the cards the site has, and a drawing drawn. */
  return (kind, item, fail) => {
    if (kind !== 'cards') return
    if (!found) fail("shows system cards, and the site has none. Add a 'cards' folder beside mndsite.yaml")
    const { system } = found
    if (item.cards != null && !Array.isArray(item.cards)) fail("takes 'cards' as a list, such as [one, two]")
    for (const name of [item.card, item.inside, item.of, ...(item.cards ?? [])].filter(n => n != null)) {
      if (!find_card(system, String(name))) fail(`names a card the site does not have: ${no_card(system, String(name))}`)
    }
    if (item.card || item.show === 'list') return
    if (item.show === 'matrix' && !item.rows) fail("shows a matrix, and needs 'rows': what to ask of each card, such as [purpose, inputs], or, with 'columns', one of status, type, tag, part of")
    try {
      const shown = { ...item, layout: item.show, ...Object.fromEntries(['inside', 'of'].filter(k => item[k]).map(k => [k, find_card(system, String(item[k])).id])), cards: item.cards?.map(n => find_card(system, String(n)).id) }
      const deck = mndmap.visual(system, shown)
      item.at = mndmap.where(system, shown)
      item.drawn = sized(mndmap.still(deck.slides[0], deck.slides[0].builds.length, `drawn${++seen.count}`))
    } catch (error) { fail(`cannot be drawn: ${(error.problems ?? [error.message]).join('; ')}`) }
  }
}


module.exports = { DATA, PAGES, READER, SHOWS, prepare_shown, read_site_system }
