/**
 * The site's system cards (docs/specifications/system-cards.md): read from the folder, or the pages,
 * the `cards` setting names; published whole as `system.json`, with a deck that plays them, and written
 * out as ordinary Markdown pages, one for the system and one for each card, that ingest then reads as
 * it does any other. The cards themselves are read by the suite's one reader, `scripts/cards.js`.
 */
const fs   = require('fs')
const path = require('path')
const { deck_of, find_card, flow_of, front, is_card_file, is_deck, no_card, noted, read_system, short } = require('./cards')

// Where the cards are played and explored, from the site's root
const DATA = 'system.json'
const DECK = 'system.md'
// The site's pages as the same kind of file, for the explorer's map
const PAGES = 'pages.json'
const READER = '_reader'

const SHOWS = ['list', 'flow', 'links', 'grid', 'cards', 'steps', 'layers', 'numbers', 'compare', 'profile', 'board']
const posix = file => file.split(path.sep).join('/')


function files_in(place) {
  /** The files at a place, a folder or one page, named as its messages will name them. */
  const stat = fs.statSync(place, { throwIfNoEntry: false })
  if (!stat) throw new Error(`mndsite.yaml: 'cards' names ${place}, which is not there`)
  if (stat.isFile()) return [{ name: path.basename(place), file: place }]
  return fs.readdirSync(place, { recursive: true }).map(posix).filter(name => !/(^|\/)(node_modules|\.)/.test(name))
    .map(name => ({ name, file: path.join(place, name) })).filter(f => fs.statSync(f.file).isFile())
}


function read_site_system(config) {
  /** The site's cards as one system and the deck that plays them; null when it has none. Cards that
   *  cannot be published stop the build, each problem on its line. */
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

  const own = files.find(f => is_deck(f.name))
  const deck = own ? with_system(text(own)) : deck_of(system, { source: DATA })
  return { system: placed(system, cards), deck, advice: system.notes.map(noted), files }
}


function with_system(deck) {
  /** An author's deck, told where its cards are when it does not say. */
  const front = /^---\n([\s\S]*?)\n---/.exec(deck)
  if (!front) return `---\nsystem: ${DATA}\n---\n\n${deck}`
  return /^system:/m.test(front[1]) ? deck.replace(/^system:.*$/m, `system: ${DATA}`) : deck.replace(/^---\n/, `---\nsystem: ${DATA}\n`)
}


// A card with a file of its own has a page of its own, whichever card holds it
const paged = (c, up) => !c.outside && (!c.parent || c.file !== up?.file || c.kids.length > 0 || c.sections.length > 0 || (c.body && c.body !== c.description))

function placed(system, { path: home, components }) {
  /** Each card with its page: its own, or its place on the page of the card it is part of. The card that holds all the
   *  rest is with the pages of the whole, every other in the components' folder. */
  const by = new Map(system.cards.map(c => [c.id, c]))
  const all = front(system)
  const page = c => `${(c.id === all ? home : components).slice(1)}/${c.id}/`
  const at = c => {
    if (c.outside) return undefined
    if (paged(c, by.get(c.parent))) return page(c)
    let up = by.get(c.parent)
    while (!paged(up, by.get(up.parent))) up = by.get(up.parent)
    return `${page(up)}#${c.id}`
  }
  const present = `${home.slice(1)}/?present`
  // The deck is of the whole system: of the card that holds the rest, where one does
  return { ...system, notes: [], deck: DECK, present, explorer: `${home.slice(1)}/${free(system, 'explore')}/`,
    cards: system.cards.map(c => ({ ...c, ...(at(c) && { page: at(c) }), ...(c.id === all && !c.deck && { deck: present }) })) }
}


function free(system, slug) {
  /** The name of a page of its own beside the cards', clear of a card of the same name. */
  while (system.cards.some(c => c.id === slug)) slug += '-page'
  return slug
}


// ── Pages ──

function safe(markdown) {
  /** A card's words as MDX: a brace, a tag or a line opening with `import` is only text. */
  return markdown.split(/(```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]*`)/).map((part, i) => i % 2 ? part : part
    .replace(/<(https?:\/\/[^\s>]+)>/g, '[$1]($1)').replace(/<!--[\s\S]*?-->/g, '')
    .replace(/[{}]/g, c => `\\${c}`).replace(/</g, '&lt;').replace(/^(im|ex)port\b/gm, (_, two) => `&#${two.charCodeAt(0)};${two[1]}port`)).join('')
}

// How large a drawing's words are on a page, at most, of the size they are drawn at
const SCALE = .72

const block = said => `\`\`\`cards\n${JSON.stringify(said)}\n\`\`\``

function front_matter(said) {
  return `---\n${Object.entries(said).filter(([, v]) => v).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n')}\n---`
}

function linked(body, system) {
  /** Links between card files, as links between their pages. */
  return body.replace(/\]\(\s*<?([^)\s:#>]+)\.mdx?(#[^)\s>]*)?>?(\s+["'][^)]*["'])?\s*\)/g, (whole, file, part, title = '') => {
    const base = file.split('/').pop().toLowerCase()
    const card = system.cards.find(c => !c.outside && (c.id === base || c.file.split('/').pop().replace(/\.mdx?$/, '').toLowerCase() === base))
    return card ? `](/${card.page.replace(/#.*/, '')}${part || (card.page.includes('#') ? `#${card.id}` : '')}${title})` : whole
  })
}

const cell = said => said.replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ')
const capital = word => word.replace(/^./, c => c.toUpperCase())
const web = url => /^(https?:\/\/|\/(?!\/))/.test(url ?? '')

function works_with(system, card) {
  /** The cards it works with, each a link and what passes between the two. */
  const by = id => system.cards.find(c => c.id === id)
  return system.lines.filter(l => l.from === card.id || l.to === card.id).map(l => {
    const out = l.from === card.id
    const other = by(out ? l.to : l.from)
    const name = other.page ? `[${safe(other.name)}](/${other.page})` : safe(other.name)
    if (l.kind === 'said' && out) return `${capital(safe(short(l.label)))} ${name}`
    return `${name} ${l.kind === 'mention' ? (out ? 'is named here' : 'names it') : l.kind === 'data' ? `${out ? 'gets' : 'gives'} ${safe(short(l.label))}` : `${safe(short(l.label))} it`}`
  })
}

function facts_of(system, card, part = false) {
  /** What a card says of itself, as a table: the same rows in the same order for every card, less those it has not.
   *  `part`, of one told of on the page of the card that holds it. */
  const list = all => all.map(safe)
  const holder = !part && system.cards.find(c => c.id === card.parent)
  const rows = [
    ['Type', [[card.type, card.status].filter(Boolean).join(', ')].filter(Boolean).map(safe)],
    ['Purpose', list([card.purpose].filter(Boolean))],
    ['Goes in', list(card.inputs)], ['Comes out', list(card.outputs)], ['Maintains', list(card.maintains)],
    ...card.facts.map(f => [capital(safe(f.name)), [safe(f.value)]]),
    ['Works with', works_with(system, card)],
    ['Part of', holder ? [`[${safe(holder.name)}](/${holder.page})`] : []],
    ['Tags', part ? list(card.tags) : []],
    ['See also', [`[The diagram](/${system.explorer}#${card.id})`, ...(web(card.url) ? [`[Its site](${card.url})`] : []), ...(web(card.repo) ? [`[Its source](${card.repo})`] : []),
      ...(/^(https?:|\/)/.test(card.deck ?? '') ? [`[Its presentation](${card.deck})`] : [])]],
  ].filter(([, said]) => said.length)
  return ['| | |', '|---|---|', ...rows.map(([name, said]) => `| **${cell(name).replaceAll(' ', '\u00a0')}** | ${said.map(cell).join('<br />')} |`)].join('\n')
}

function card_page(system, card, home) {
  /** One card as an ordinary page: a line, a table of what it says, its prose, and what is inside it. */
  const own = card.kids.map(id => system.cards.find(c => c.id === id))
  const small = own.filter(c => !paged(c, card))
  const prose = text => linked(safe(text), system)
  // What the one that holds all the rest is made of is the overview's to show
  const whole = card.id === front(system)
  const drawn = whole ? [] : [
    ...(flow_of(system, card.id) ? [block({ show: 'flow', inside: card.id, title: `How ${card.name} works` })] : []),
    ...(system.lines.some(l => own.some(k => k.id === l.from) && own.some(k => k.id === l.to)) ? [block({ show: 'links', cards: own.map(k => k.id), title: `Inside ${card.name}` })] : []),
    ...(own.length > small.length ? [block({ show: 'list', cards: own.filter(k => !small.includes(k)).map(k => k.id) })] : []),
  ]
  return [
    front_matter({ title: card.name, description: card.description, tags: card.tags.length && card.tags }),
    `# ${safe(card.name)}`, ...(card.description ? [safe(card.description)] : []), facts_of(system, card),
    ...(card.body && card.body !== card.description ? [prose(card.body)] : []),
    ...card.sections.map(s => `## ${safe(s.title)}\n\n${prose(s.body)}`),
    ...(own.length ? [`## Inside ${safe(card.name)}`] : []),
    ...(whole && own.length ? [`The [overview](${home}/) shows how its parts work together.`] : []),
    ...drawn,
    ...small.map(k => [`### ${safe(k.name)} [#${k.id}]`, ...(k.description ? [safe(k.description)] : []), facts_of(system, k, true)].join('\n\n')),
  ].join('\n\n') + '\n'
}

function overview(system, title) {
  /** The page of the whole system: its cards, how work moves through them, how they relate, and its presentation. */
  // Where one card holds all the rest, they are what the system is
  const all = system.cards.find(c => c.id === front(system))
  const top = system.cards.filter(c => c.parent === all?.id || c.outside)
  const own = top.filter(c => !c.outside)
  if (all) own.sort((a, b) => all.kids.indexOf(a.id) - all.kids.indexOf(b.id))
  const joined = system.lines.some(l => top.some(c => c.id === l.from)) && top.length > 1
  return [
    front_matter({ title: 'Overview', folder_title: title, description: system.description }),
    '# Overview', ...(system.description ? [safe(system.description)] : []),
    '## Components', block({ show: 'list', cards: own.map(c => c.id) }),
    ...(flow_of(system, all?.id) ? ['## How it flows', 'What goes in, what each passes on, and what comes out.', block({ show: 'flow', title: 'How it flows' })] : []),
    ...(joined ? ['## How they relate', block({ show: 'links', title: 'How they relate' })] : []),
    `[Move around in the diagram](./${free(system, 'explore')}/)`,
    '## Presentation', `\`\`\`stack\n${JSON.stringify({ deck: `/${DECK}`, title: system.title, ...(system.description && { text: system.description }) })}\n\`\`\``,
  ].join('\n\n') + '\n'
}


function write_pages(found, root, config) {
  /** The cards' pages, as Markdown in two ordinary folders for ingest: the system as a whole, and its components, where
   *  it has any. Returns the order of the pages in each, `{ [folder]: [its pages] }`. */
  const { system } = found
  const [home, components] = [config.cards.path, config.cards.components].map(at => at.slice(1))
  // Each page is as old as the file its card is in
  const age = file => found.files.find(f => f.name === file)?.file
  const put = (at, text, file) => {
    const to = path.join(root, `${at}.md`)
    fs.mkdirSync(path.dirname(to), { recursive: true })
    fs.writeFileSync(to, text)
    const { mtime } = fs.statSync(age(file) ?? found.files[0].file)
    fs.utimesSync(to, mtime, mtime)
  }
  // Over every site of the network while its index answers, else over this one's own cards
  const wide = config.network ? `?wide=${encodeURIComponent(`${config.network}api/system`)}` : ''
  const explore = free(system, 'explore')
  put(`${home}/index`, overview(system, config.cards.name))
  put(`${home}/${explore}`, `${front_matter({ title: 'Explore', description: 'Every card and page, to move around in', layout: 'app', app: `/${READER}/${wide}` })}\n`)
  // The cards as they were written, one that holds others before those
  const by = new Map(system.cards.map(c => [c.id, c]))
  const own = system.cards.filter(c => !c.parent).flatMap(function under(c) { return [c, ...c.kids.map(id => by.get(id)).flatMap(under)] }).filter(c => paged(c, by.get(c.parent)))
  for (const c of own) put(c.page.replace(/\/$/, ''), card_page(system, c, config.cards.path), c.file)
  const in_folder = folder => own.filter(c => c.page.startsWith(`${folder}/`)).map(c => c.id)
  const parts = in_folder(components)
  return { [home]: [...in_folder(home), explore], ...(parts.length && { [components]: parts }) }
}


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
    for (const name of [item.card, item.inside, ...(item.cards ?? [])].filter(n => n != null)) {
      if (!find_card(system, String(name))) fail(`names a card the site does not have: ${no_card(system, String(name))}`)
    }
    if (item.card || ['list', 'open'].includes(item.show)) return
    try {
      const deck = mndmap.visual(system, { ...item, layout: item.show, ...(item.inside && { inside: find_card(system, String(item.inside)).id }), cards: item.cards?.map(n => find_card(system, String(n)).id) })
      item.drawn = sized(mndmap.still(deck.slides[0], deck.slides[0].builds.length, `drawn${++seen.count}`))
    } catch (error) { fail(`cannot be drawn: ${(error.problems ?? [error.message]).join('; ')}`) }
  }
}


module.exports = { DATA, DECK, PAGES, READER, SHOWS, prepare_shown, read_site_system, write_pages }
