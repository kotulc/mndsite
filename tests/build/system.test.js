/** System cards: read from a site's folder, checked, and published as data and pages. */
const fs   = require('fs')
const os   = require('os')
const path = require('path')

const mockVisual = jest.fn((system, { layout, cards }) => ({ slides: [{ title: layout, cards, builds: [] }] }))
jest.mock('mndmap', () => ({ visual: (...a) => mockVisual(...a), still: (slide, step, name) => `<svg id="${name}"/>` }), { virtual: true })
const { load_config } = require('../../scripts/config')
const ingest = require('../../scripts/ingest')

let tmp
beforeEach(() => { tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mndsite-system-')); jest.spyOn(console, 'log').mockImplementation(() => {}) })
afterEach(() => { fs.rmSync(tmp, { recursive: true, force: true }); jest.restoreAllMocks() })

const put = (name, text) => { fs.mkdirSync(path.dirname(path.join(tmp, name)), { recursive: true }); fs.writeFileSync(path.join(tmp, name), text) }
const out = name => fs.readFileSync(path.join(tmp, 'work', name), 'utf8')
const has = name => fs.existsSync(path.join(tmp, 'work', name))

async function build(config = '') {
  put('mndsite.yaml', `title: Shop\n${config}`)
  if (!fs.existsSync(path.join(tmp, 'docs'))) put('docs/index.md', '# Home\n')
  await ingest.run({ ...load_config(path.join(tmp, 'mndsite.yaml')), root: path.join(tmp, 'work') })
}
const shop = () => {
  put('cards/checkout.md', '# Checkout\ntype: service\ndescription: Takes the order.\nuses: Ledger\n\nA {brace}, a <tag> and [the ledger](ledger.md).\n\nimport nothing\n\n## Basket\ndescription: Holds what is picked.\n')
  put('cards/ledger.md', 'description: Keeps every sale.\n')
}


test('test_a_folder_of_cards_is_published_without_a_setting', async () => {
  shop()
  await build()
  const system = JSON.parse(out('public/system.json'))
  expect(system.title).toBe('Shop')
  expect(Object.fromEntries(system.cards.map(c => [c.id, c.page]))).toEqual({ checkout: 'components/checkout/', basket: 'components/checkout/#basket', ledger: 'components/ledger/' })
  expect(system).toMatchObject({ deck: 'system.md', explorer: 'system/explore/' })
  expect(out('public/system.md')).toContain('system: system.json')
  expect(has('public/_reader/index.html')).toBe(true)
  expect(JSON.parse(out('public/mnd.json'))).toMatchObject({ system: '/system.json', charts: [{ title: 'Shop', url: '/system.md', page: '/system' }] })
  expect(JSON.parse(out('public/mnd.json')).app).toBeUndefined()
  // Two folders like any other: pages in them and nothing else
  expect(JSON.parse(out('pages/_meta.json'))).toMatchObject({ system: 'System', components: 'Components' })
  expect(JSON.parse(out('pages/system/_meta.json'))).toEqual({ index: 'Overview', explore: 'Explore' })
  expect(JSON.parse(out('pages/components/_meta.json'))).toEqual({ index: { display: 'hidden' }, checkout: 'Checkout', ledger: 'Ledger' })
})

test('test_a_cards_words_are_text_and_its_links_lead_to_pages', async () => {
  shop()
  await build()
  const page = out('pages/components/checkout.mdx')
  expect(page).toContain('A \\{brace\\}, a &lt;tag> and [the ledger](/components/ledger/).')
  expect(page).toContain('| **Type** | service |\n| **Works\u00a0with** | Uses [Ledger](/components/ledger/) |\n| **See\u00a0also** | [The diagram](/system/explore/#checkout) |')
  expect(page).not.toMatch(/^import nothing/m)
  expect(page).toContain('### Basket [#basket]')
})

test('test_cards_are_found_by_search', async () => {
  shop()
  await build()
  expect(JSON.stringify(JSON.parse(out('public/search-index.json'))['/components/checkout'])).toMatch(/Uses Ledger.*Basket.*Holds what is picked/)
})

test('test_a_site_without_cards_has_none_of_it', async () => {
  put('cards/notes.txt', 'Not a card')
  await build()
  expect(has('public/system.json')).toBe(false)
  expect(has('pages/system')).toBe(false)
  shop()
  await build('cards: none')
  expect(has('public/system.json')).toBe(false)
})

test('test_cards_that_go_leave_nothing_behind', async () => {
  shop()
  await build()
  fs.rmSync(path.join(tmp, 'cards'), { recursive: true })
  await build()
  expect(has('public/system.json')).toBe(false)
  // The map of its pages still has the explorer
  expect(has('public/_reader')).toBe(true)
})

test('test_a_card_with_a_slip_stops_the_build_and_says_where', async () => {
  shop()
  put('cards/refunds.md', '# Refunds\ndescription: Gives money back.\nuses: Leger\n')
  await expect(build()).rejects.toThrow(/refunds\.md:1 {2}Refunds: it relates to "Leger".*Did you mean Ledger\?/)
})

test('test_an_authors_deck_is_used_with_the_sites_cards', async () => {
  shop()
  put('cards/deck.md', '---\ntitle: My talk\nsystem: elsewhere.json\n---\n# My talk\n')
  await build()
  expect(out('public/system.md')).toBe('---\ntitle: My talk\nsystem: system.json\n---\n# My talk\n')
})

test('test_a_cards_block_shows_cards_on_any_page', async () => {
  shop()
  put('docs/index.md', '# Home\n\n```cards\n- { show: links, cards: [Checkout, ledger] }\n- card: Ledger\n```\n')
  await build()
  expect(out('pages/index.mdx')).toMatch(/<SiteCards items=\{\[\{"show":"links","cards":\["Checkout","ledger"\],"drawn":"<svg id=/)
  expect(mockVisual).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ layout: 'links', cards: ['checkout', 'ledger'] }))
})

test('test_a_cards_block_names_only_what_is_there', async () => {
  shop()
  put('docs/index.md', '```cards\ncard: Chekout\n```\n')
  await expect(build()).rejects.toThrow('Did you mean Checkout?')
  put('docs/index.md', '```cards\nshow: pie\n```\n')
  await expect(build()).rejects.toThrow("'show: pie', which can be")
  await expect(build('cards: none')).rejects.toThrow("which can be")
  put('docs/index.md', '```cards\nshow: list\n```\n')
  await expect(build('cards: none')).rejects.toThrow('the site has none')
})

test('test_cards_keep_clear_of_the_sites_own_pages', async () => {
  shop()
  put('docs/system.md', '# Ours\n')
  await expect(build()).rejects.toThrow("Set 'cards: { path: /another-name/ }'")
  await build('cards: { path: /parts/, name: Parts }')
  expect(JSON.parse(out('public/system.json')).explorer).toBe('parts/explore/')
  expect(JSON.parse(out('pages/_meta.json')).parts).toBe('Parts')
  put('docs/components/index.md', '# Ours\n')
  await expect(build('cards: { path: /parts/ }')).rejects.toThrow("Set 'cards: { components: /another-name/ }'")
})

test('test_the_cards_setting_is_checked', () => {
  const load = body => { put('mndsite.yaml', `title: t\n${body}`); return load_config(path.join(tmp, 'mndsite.yaml')) }
  expect(load('cards: ./README.md').cards).toMatchObject({ from: [path.join(tmp, 'README.md')], path: '/system' })
  expect(() => load('cards: { folder: ./x }')).toThrow("'cards' has no 'folder'")
  expect(() => load('cards: { path: /a/b/ }')).toThrow('one folder of the site')
})

test('test_any_site_has_a_map_of_its_pages_unless_it_offers_no_browsing', async () => {
  put('docs/index.md', '# Home\n\nSee [the start](/guide/start).\n')
  put('docs/guide/start.md', '# Start\n\nWords to weigh.\n')
  await build()
  const { cards, lines } = JSON.parse(out('public/pages.json'))
  expect(cards.map(c => [c.name, c.parent, c.page])).toEqual(expect.arrayContaining([['Start', 'guide', 'guide/start/']]))
  expect(lines).toEqual([{ from: 'home', to: 'guide-start', label: '', kind: 'link' }])
  expect(cards.every(c => c.is === 'page')).toBe(true)
  expect(JSON.parse(out('public/site-meta.json')).cards).toBe('/cards')
  expect(out('pages/cards.mdx')).toContain('/_reader/?system=../pages.json"')
  await build('display:\n  pages: false\n')
  for (const gone of ['public/pages.json', 'public/_reader', 'pages/cards.mdx']) expect(has(gone)).toBe(false)
})

test('test_the_cards_view_keeps_clear_of_a_page_of_the_same_name', async () => {
  put('docs/cards.md', '# Our cards\n')
  await build()
  expect(out('pages/cards.mdx')).toContain('Our cards')
  expect(JSON.parse(out('public/site-meta.json')).cards).toBe('/cards-pages')
})

test('test_a_card_that_holds_the_rest_opens_on_what_it_holds', async () => {
  put('cards/hub.md', '# Hub\ndescription: Holds them.\ninputs: docs\noutputs: pages\ncontains: Press, Reader\n')
  put('cards/press.md', '# Press\ndescription: Makes pages.\ninputs: docs (Markdown)\noutputs: pages\n')
  put('cards/reader.md', '# Reader\ndescription: Reads them.\ninputs: pages\n')
  await build()
  const index = out('pages/system/index.mdx')
  expect(index).toContain('title: "Overview"')
  // One page shows it whole, a section for each way to see it
  expect(index.match(/^## .*/gm)).toEqual(['## Components', '## How it flows', '## How they relate', '## Presentation'])
  expect(index).toMatch(/"show":"flow"[\s\S]*"show":"links"[\s\S]*\(\.\/explore\/\)[\s\S]*"deck":"\/system\.md"/)
  expect(Object.keys(JSON.parse(out('pages/system/_meta.json')))).toEqual(['index', 'hub', 'explore'])
  expect(Object.keys(JSON.parse(out('pages/components/_meta.json')))).toEqual(['index', 'press', 'reader'])
  expect(JSON.parse(out('public/system.json')).present).toBe('system/?present')
  expect(index).toContain('"show":"list","cards":["press","reader"]')
  // Each has a page of its own still, being a file of its own
  expect(JSON.parse(out('public/system.json')).cards.map(c => c.page)).toEqual(['system/hub/', 'components/press/', 'components/reader/'])
  // What it holds is drawn once, on the overview
  expect(out('pages/system/hub.mdx')).toContain('The [overview](/system/) shows')
  expect(mockVisual).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ layout: 'flow' }))
})

test('test_pages_stand_in_the_card_that_holds_the_rest_and_a_cards_own_page_does_not', async () => {
  put('cards/hub.md', '# Hub\ndescription: Holds them.\ncontains: Press\n')
  put('cards/press.md', '# Press\ndescription: Makes pages.\n')
  put('docs/index.md', '# Home\n')
  put('docs/guide/start.md', '# Start\n\nWords.\n')
  await build()
  const { cards } = JSON.parse(out('public/system.json'))
  expect(cards.find(c => c.id === 'hub').pages).toMatchObject({ at: 'pages.json', count: 2, top: expect.arrayContaining([expect.objectContaining({ name: 'Guide' })]) })
  expect(cards.find(c => c.id === 'press').pages).toBeUndefined()
  expect(JSON.parse(out('public/pages.json')).cards.some(c => /^(system|components)\//.test(c.page))).toBe(false)
  expect(JSON.parse(out('public/site-meta.json')).cards).toBe('/system/explore')
})
