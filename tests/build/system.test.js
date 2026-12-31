/** System cards: read from a site's folder, checked, and published as data. */
const fs   = require('fs')
const os   = require('os')
const path = require('path')

const mockVisual = jest.fn((system, { layout, cards }) => ({ slides: [{ title: layout, cards, builds: [] }] }))
jest.mock('mndmap', () => ({ visual: (...a) => mockVisual(...a), where: (system, { layout }) => `?view=${layout}`, still: (slide, step, name) => `<svg id="${name}"/>` }), { virtual: true })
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


test('test_a_folder_of_cards_is_published_without_a_setting_and_makes_no_pages', async () => {
  shop()
  put('docs/ledger.md', '---\ncard: Ledger\n---\n\n# The ledger\n')
  await build()
  const system = JSON.parse(out('public/system.json'))
  expect(system.title).toBe('Shop')
  // A card's page is the one that says so
  expect(Object.fromEntries(system.cards.map(c => [c.id, c.page]))).toEqual({ checkout: undefined, basket: undefined, ledger: 'ledger/' })
  expect(system).toMatchObject({ explorer: 'cards/', reader: '_reader/index.html' })
  expect(has('public/_reader/index.html')).toBe(true)
  expect(JSON.parse(out('public/mnd.json'))).toMatchObject({ system: '/system.json', charts: [] })
  expect(JSON.parse(out('public/mnd.json')).app).toBeUndefined()
  expect(Object.keys(JSON.parse(out('pages/_meta.json')))).toEqual(['index', 'ledger', 'browse', 'cards'])
  expect(out('pages/cards.mdx')).toContain('src={"/_reader/"}')
  expect([has('pages/system'), has('pages/components'), has('public/system.md')]).toEqual([false, false, false])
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

test('test_a_cards_block_shows_cards_on_any_page', async () => {
  shop()
  put('docs/index.md', '# Home\n\n```cards\n- { show: links, cards: [Checkout, ledger] }\n- card: Ledger\n```\n')
  await build()
  expect(out('pages/index.mdx')).toMatch(/<SiteCards items=\{\[\{"show":"links","cards":\["Checkout","ledger"\],"at":"\?view=links","drawn":"<svg id=/)
  expect(mockVisual).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ layout: 'links', cards: ['checkout', 'ledger'] }))
  put('docs/index.md', '```cards\n- { show: around, of: Checkout }\n- { show: map }\n- { show: cycle }\n```\n')
  await build()
  expect(mockVisual).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ layout: 'around', of: 'checkout' }))
  put('docs/index.md', '```cards\n{ show: matrix, columns: tag, rows: status }\n```\n')
  await build()
  expect(mockVisual).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ layout: 'matrix', columns: 'tag', rows: 'status' }))
  put('docs/index.md', '```cards\nshow: matrix\n```\n')
  await expect(build()).rejects.toThrow("needs 'rows'")
})

test('test_a_cards_block_names_only_what_is_there', async () => {
  shop()
  put('docs/index.md', '```cards\ncard: Chekout\n```\n')
  await expect(build()).rejects.toThrow('Did you mean Checkout?')
  put('docs/index.md', '```cards\n{ show: around, of: Chekout }\n```\n')
  await expect(build()).rejects.toThrow('Did you mean Checkout?')
  put('docs/index.md', '```cards\nshow: pie\n```\n')
  await expect(build()).rejects.toThrow("'show: pie', which can be")
  await expect(build('cards: none')).rejects.toThrow("which can be")
  put('docs/index.md', '```cards\nshow: list\n```\n')
  await expect(build('cards: none')).rejects.toThrow('the site has none')
})

test('test_a_site_may_have_pages_of_any_name_beside_its_cards', async () => {
  shop()
  for (const name of ['system', 'components', 'cards']) put(`docs/${name}.md`, '# Ours\n')
  await build()
  expect(out('pages/cards.mdx')).toContain('Ours')
  expect(JSON.parse(out('public/system.json')).explorer).toBe('cards-pages/')
})

test('test_cards_alone_are_a_site_that_opens_on_them', async () => {
  shop()
  fs.mkdirSync(path.join(tmp, 'docs'))
  await build('landing_page: /cards/\n')
  expect(out('pages/index.mdx')).toContain('/cards/')
})

test('test_the_cards_setting_is_checked', () => {
  const load = body => { put('mndsite.yaml', `title: t\n${body}`); return load_config(path.join(tmp, 'mndsite.yaml')) }
  expect(load('cards: ./README.md').cards).toMatchObject({ from: [path.join(tmp, 'README.md')] })
  expect(() => load('cards: { folder: ./x }')).toThrow("'cards' has no 'folder'")
})

test('test_any_site_has_a_map_of_its_pages_unless_it_offers_no_browsing', async () => {
  put('docs/index.md', '# Home\n\nSee [the start](/guide/start).\n')
  put('docs/guide/start.md', '# Start\n\nWords to weigh.\n\n## Next [#next]\n\n![A plot](../_assets/plot.svg)\n\n![Gone](../elsewhere/x.png)\n')
  put('docs/_assets/plot.svg', '<svg/>')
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

test('test_pages_stand_in_the_card_that_holds_the_rest_and_a_cards_own_page_does_not', async () => {
  put('cards/hub.md', '# Hub\ndescription: Holds them.\ncontains: Press\n')
  put('cards/press.md', '# Press\ndescription: Makes pages.\n')
  put('docs/index.md', '# Home\n')
  put('docs/guide/start.md', '# Start\n\nWords.\n')
  await build()
  const { cards } = JSON.parse(out('public/system.json'))
  expect(cards.find(c => c.id === 'hub').pages).toMatchObject({ at: 'pages.json', count: 2, top: expect.arrayContaining([expect.objectContaining({ name: 'Guide' })]) })
  expect(cards.find(c => c.id === 'press').pages).toBeUndefined()
  expect(JSON.parse(out('public/site-meta.json')).cards).toBe('/cards')
})

test('test_a_page_can_be_a_card_s_own_and_an_app_can_be_the_explorer', async () => {
  put('cards/shop.md', '# Shop\n\ndescription: Sells.\ncontains: Till\n\n## Till\n\ndescription: Takes the money.\n')
  put('cards/bank.md', '# Bank\n\ndescription: Pays.\nuses: Shop\n')
  put('docs/tools/shop.md', '---\ntitle: The shop\ncard: Shop\n---\n\n# The shop\n\nOurs.\n')
  put('docs/app.md', '---\ntitle: App\nlayout: app\napp: /assets/app/\ncover: /assets/view.jpg\n---\n')
  put('docs/start.md', '# Start\n\n```app\nopen: /app/\n```\n')
  await build('cards: { from: ./cards, explorer: /app/ }\n')
  const { cards, explorer } = JSON.parse(out('public/system.json'))
  expect(explorer).toBe('app/')
  expect(cards.find(c => c.id === 'shop').page).toBe('tools/shop/')
  expect(cards.find(c => c.id === 'till').page).toBe('tools/shop/')
  expect(cards.find(c => c.id === 'bank').page).toBeUndefined()
  expect([has('pages/cards.mdx'), has('public/_reader')]).toEqual([false, true])
  expect(JSON.parse(out('public/site-meta.json')).cards).toBe('/app')
  expect(out('pages/start.mdx')).toMatch(/<SiteLaunch items=.*"image":"\/assets\/view.jpg"/)
  // The app may be the site's front page
  fs.rmSync(path.join(tmp, 'docs/app.md'))
  put('docs/home.md', '---\ntitle: Library\nlayout: app\napp: /assets/app/\n---\n')
  await build('cards: { from: ./cards, explorer: / }\n')
  expect([JSON.parse(out('public/system.json')).explorer, JSON.parse(out('public/site-meta.json')).cards, JSON.parse(out('public/mnd.json')).app]).toEqual(['./', '/', '/'])
  // In an app on another site: links go there, by the copy beside this one
  put('mndsite.yaml', 'title: Shop\ncards: { from: ./cards, explorer: "https://flow.test/app/" }\nmirrors: { "https://flow.test/": "http://localhost:1/flow/", "https://flow.test/app/": "http://localhost:1/flow/app/" }\n')
  await ingest.run({ ...load_config(path.join(tmp, 'mndsite.yaml')), root: path.join(tmp, 'work') })
  expect(JSON.parse(out('public/system.json')).explorer).toBe('http://localhost:1/flow/app/')
  expect([has('pages/cards.mdx'), has('public/_reader')]).toEqual([false, true])
  put('docs/tools/shop.md', '---\ncard: Shoop\n---\n\n# The shop\n')
  await expect(build('')).rejects.toThrow(/Did you mean|there is no|names a card/)
})
