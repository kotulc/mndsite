/** A site's membership of an index: the `network` setting, and what `mnd.json` says. */
const fs   = require('fs')
const os   = require('os')
const path = require('path')
const { load_config } = require('../../scripts/config')
const ingest = require('../../scripts/ingest')

let tmp
beforeEach(() => { tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mndsite-network-')); jest.spyOn(console, 'log').mockImplementation(() => {}) })
afterEach(() => { fs.rmSync(tmp, { recursive: true, force: true }); jest.restoreAllMocks() })

const config = body => {
  const file = path.join(tmp, 'mndsite.yaml')
  fs.writeFileSync(file, `title: t\n${body}`)
  return load_config(file)
}


test('test_a_network_answers_search_and_a_ping_is_asked_for', () => {
  const cfg = config('network: https://index.example.org')
  expect(cfg.network).toBe('https://index.example.org/')
  expect(cfg.search).toEqual({ global: 'https://index.example.org/api/search' })
  expect(config('network: https://i.example.org\nsearch: none').search).toBeNull()
  expect(config('network: https://i.example.org\nsearch: { ping: https://live.example.org/api/ping }').search).toEqual({ global: 'https://i.example.org/api/search', ping: 'https://live.example.org/api/ping' })
  expect([config('').network, config('').search]).toEqual(['', null])
})

test('test_a_site_its_index_serves_asks_at_its_own_address', () => {
  expect(config('network: /').search).toEqual({ global: '/api/search' })
})

test('test_a_network_that_is_no_address_is_refused', () => {
  for (const bad of ['index.example.org', 'javascript:alert(1)', 'https://a:b@x.org/', '/index']) {
    expect(() => config(`network: "${bad}"`)).toThrow("'network' must be the address of an index")
  }
})

test('test_a_site_says_who_it_is_and_what_charts_it_holds', async () => {
  const put = (name, text) => { fs.mkdirSync(path.dirname(path.join(tmp, name)), { recursive: true }); fs.writeFileSync(path.join(tmp, name), text) }
  put('docs/index.md', '# Home\n\n![A desk](./_assets/desk.jpg)\n\n`![not](/one.png)`\n\n```md\n![nor](/two.png)\n```\n\n```stage\n- { title: The shop, text: Open, image: /assets/shop.jpg, open: /play/ }\n```\n\n```stack\n- { deck: /_assets/one.md, text: The first }\n- { deck: /assets/two.deck.yaml }\n- { pages: /guide/ }\n```\n')
  put('docs/drawn.md', '# Drawn\n\n```mermaid\ngraph TD\n```\n\n<video src="/a.mp4" />\n\n`<audio >`\n')
  put('docs/play.md', '---\nlayout: app\napp: /assets/app/\n---\n')
  put('docs/hidden.md', '---\nstatus: draft\n---\n```stack\ndeck: /_assets/secret.md\n```\n')
  put('docs/_assets/one.md', '# One deck\n')
  put('site/assets/two.deck.yaml', 'title: Two deck\nslides: []\n')
  put('site/assets/app/index.html', '<p>app')
  const cfg = config('description: A line\nnetwork: https://index.example.org\nassets: ./site/assets')
  await ingest.run({ ...cfg, root: path.join(tmp, 'work') })
  const { pages } = JSON.parse(fs.readFileSync(path.join(tmp, 'work/public/site-meta.json'), 'utf8'))
  expect(Object.fromEntries(pages.map(page => [page.url, page.shows]))).toEqual({ '/': ['presentation', 'image', 'code'], '/drawn': ['diagram', 'video'], '/play': undefined })
  expect(JSON.parse(fs.readFileSync(path.join(tmp, 'work/public/mnd.json'), 'utf8'))).toEqual({
    version: 1, title: 't', description: 'A line', network: 'https://index.example.org/', app: '/play/',
    charts: [
      { title: 'One deck', text: 'The first', url: '/_assets/one.md', page: '/' },
      { title: 'Two deck', url: '/assets/two.deck.yaml', page: '/' },
    ],
    media: [
      { kind: 'image', title: 'The shop', text: 'Open', url: '/assets/shop.jpg', page: '/', on: 't' },
      { kind: 'image', title: 'A desk', url: '/_assets/desk.jpg', page: '/', on: 't' },
      { kind: 'video', title: 'Drawn', url: '/a.mp4', page: '/drawn', on: 'Drawn' },
    ],
  })
})
