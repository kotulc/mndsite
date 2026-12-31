/**
 * Unit and integration tests for the ingest pipeline's sort ordering.
 * Imports exported functions directly from ingest.js.
 */
const fs   = require('fs')
const os   = require('os')
const path = require('path')
const { execFileSync } = require('node:child_process')

const { parse_fm, sort_entries, extract_content, norm_path, slug_to_title } = require('../../scripts/ingest')
const { load_config } = require('../../scripts/config')
const ingest = require('../../scripts/ingest')


/** This site's own config without its system cards, which are tested apart (system.test.js). */
const own_config = () => ({ ...load_config(ROOT_CFG), cards: null })

function entry(slug, opts = {}) {
  return { slug, title: slug, published: opts.date || '' }
}

const TEST_REL  = 'test-dir'
const ARRAY_REL  = '__test-array__'
const NAV_ORDER = { [ARRAY_REL]: ['pinned-b', 'pinned-a'] }


describe('sort_entries — alphabetical (default)', () => {
  test('test_sort_alpha', () => {
    const result = sort_entries([entry('zebra'), entry('apple'), entry('mango')], TEST_REL)
    expect(result.map(e => e.slug)).toEqual(['apple', 'mango', 'zebra'])
  })

  test('test_sort_index_always_first', () => {
    const result = sort_entries([entry('zebra'), entry('index'), entry('apple')], TEST_REL)
    expect(result[0].slug).toBe('index')
  })
})


describe('sort_entries — array nav_order', () => {
  test('test_sort_array_pins_listed_slugs_first', () => {
    const result = sort_entries([
      entry('unlisted-z'),
      entry('pinned-a'),
      entry('unlisted-a'),
      entry('pinned-b'),
    ], ARRAY_REL, NAV_ORDER)
    expect(result.map(e => e.slug)).toEqual(['pinned-b', 'pinned-a', 'unlisted-a', 'unlisted-z'])
  })

  test('test_sort_array_unlisted_alpha', () => {
    const result = sort_entries([
      entry('pinned-b'),
      entry('newer'),
      entry('older'),
    ], ARRAY_REL, NAV_ORDER)
    const keys = result.map(e => e.slug)
    expect(keys[0]).toBe('pinned-b')
    expect(keys.slice(1)).toEqual(['newer', 'older'])
  })
})


describe('extract_content', () => {
  test('test_extract_strips_frontmatter', () => {
    const mdx = '---\ntitle: Test\n---\n\nBody text.\n'
    expect(extract_content(mdx)).toBe('Body text.')
  })

  test('test_extract_strips_leading_h1', () => {
    const mdx = '---\ntitle: T\n---\n\n# My Page\n\nBody text.\n'
    expect(extract_content(mdx)).toBe('Body text.')
  })

  test('test_extract_strips_top_level_imports', () => {
    const mdx = '---\ntitle: T\n---\n\nimport Foo from \'./Foo\'\n\nBody.\n'
    expect(extract_content(mdx)).toBe('Body.')
  })

  test('test_extract_preserves_imports_in_code_fences', () => {
    const mdx = [
      '---', 'title: T', '---', '',
      '```js',
      'import React from \'react\'',
      '```',
      '',
      'Body.',
    ].join('\n')
    expect(extract_content(mdx)).toContain('import React from \'react\'')
  })
})


const ROOT_CFG = path.join(__dirname, '../../mndsite.yaml')

// Ingest the repo's own content into a temp root, so the generated pages/ and
// public/site-meta.json the dev server and the other suites read stay untouched.
let root
const pages_dir = () => path.join(root, 'pages')

beforeAll(async () => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'mndsite-ingest-'))
  await ingest.run({ ...own_config(), root })
})

afterAll(() => fs.rmSync(root, { recursive: true, force: true }))

describe('pages output ordering', () => {
  test('repeat ingestion preserves unchanged routes and removes obsolete output', async () => {
    const article = path.join(pages_dir(), 'configure/frontmatter.mdx')
    const stale = path.join(pages_dir(), 'obsolete.mdx')
    fs.utimesSync(article, 100, 100)
    fs.writeFileSync(stale, '# Obsolete')
    await ingest.run({ ...own_config(), root })
    expect(fs.statSync(article).mtimeMs).toBe(100000)
    expect(fs.existsSync(stale)).toBe(false)
  })

  test('test_folder_meta_follows_nav_order', () => {
    const expected = own_config().nav_order.configure
    const meta = JSON.parse(fs.readFileSync(path.join(pages_dir(), 'configure', '_meta.json'), 'utf8'))
    const keys = Object.keys(meta).filter(k => k !== 'index')
    expect(keys.slice(0, expected.length)).toEqual(expected)
  })

  test('the feed selection leaves the content tree in navigation order', () => {
    const meta = JSON.parse(fs.readFileSync(path.join(pages_dir(), 'updates', '_meta.json'), 'utf8'))
    const cards = JSON.parse(fs.readFileSync(path.join(root, 'public', 'post-feed.json'), 'utf8'))
    expect(Object.keys(meta).filter(slug => slug !== 'index'))
      .toEqual(['publishing-updates', 'welcome'])
    expect(cards.map(card => card.href)).toEqual(['/updates/publishing-updates', '/updates/welcome'])
    const nav = JSON.parse(fs.readFileSync(path.join(pages_dir(), '_meta.json'), 'utf8'))
    expect(nav.updates).toBe('Updates')
  })

  test('the browse route stays out of the site tree, and the home page is in it', () => {
    const meta = JSON.parse(fs.readFileSync(path.join(pages_dir(), '_meta.json'), 'utf8'))
    expect(meta.index).toBe('Introduction')
    // The list of pages has the sidebar, for the way to the cards
    expect(meta.browse).toEqual({ display: 'hidden', theme: { toc: true, pagination: false } })
    expect(fs.readFileSync(path.join(pages_dir(), 'configure', 'index.mdx'), 'utf8')).toContain('<AutoRedirect')
  })

  test('the home page is at the root and Pages renders at Browse', () => {
    const site = JSON.parse(fs.readFileSync(path.join(root, 'public/site-meta.json'), 'utf8'))
    expect(site.browse).toBe('/browse')
    expect(fs.readFileSync(path.join(pages_dir(), 'browse.mdx'), 'utf8')).toContain('<Browse />')
    expect(site.pages[0].url).toBe('/')
  })
})

test('reading card indexing uses rendered heading IDs and honors page overrides', async () => {
  const content = path.join(root, 'reading-sources')
  const destination = path.join(root, 'reading-output')
  fs.mkdirSync(content)
  fs.writeFileSync(path.join(content, 'nested.md'), [
    '---', 'reading_cards_depth: 3', '---', '', '# Nested', '',
    'Repeat', '------', '', 'Parent prose.', '', '### Detail', '', 'First child.', '',
    '```text', '## Example in code', '```', '', '## Repeat', '', '### Detail', '', 'Second child.',
  ].join('\n'))
  fs.writeFileSync(path.join(content, 'plain.md'), '---\nreading_cards: false\n---\n\n# Plain\n\n## Stays visible\n')
  fs.writeFileSync(path.join(content, 'default.md'), '# Default\n\n## Card\n\n### Inline\n\nInline prose.\n')
  fs.writeFileSync(path.join(content, 'summary.md'), '---\nreading_cards:\n  card: A short preview\n---\n\n# Summary\n\n## Card\n')
  const config = { ...own_config(), reading_cards: { max_depth: 2 }, content, root: destination, feed: null, landing_page: '' }
  // Start without a live pages/ directory, as on the deployment runner.
  execFileSync(process.execPath, [
    '-e', "require(process.argv[1]).run(JSON.parse(require('node:fs').readFileSync(0, 'utf8')))",
    require.resolve('../../scripts/ingest'),
  ], { cwd: content, input: JSON.stringify(config) })

  const search = JSON.parse(fs.readFileSync(path.join(destination, 'public', 'search-index.json'), 'utf8'))
  expect(search['/nested'].cards.map(({ id, parents }) => [id, parents])).toEqual([
    ['repeat', []], ['detail', ['Repeat']], ['repeat-1', []], ['detail-1', ['Repeat']],
  ])
  expect(search['/nested'].cards[0].text).not.toContain('First child.')
  expect(search['/nested'].cards[1].text).toContain('## Example in code')
  expect(search['/default'].cards.map(card => card.id)).toEqual(['card'])
  expect(search['/default'].cards[0].text).toContain('Inline prose.')
  expect(typeof search['/plain']).toBe('string')
  expect(fs.readFileSync(path.join(destination, 'pages', 'plain.mdx'), 'utf8')).not.toContain('MndReadingArticle')

  await ingest.run({ ...config, reading_cards: false })

  const disabledSearch = JSON.parse(fs.readFileSync(path.join(destination, 'public', 'search-index.json'), 'utf8'))
  for (const slug of ['default', 'nested', 'plain', 'summary']) {
    expect(typeof disabledSearch[`/${slug}`]).toBe('string')
    expect(fs.readFileSync(path.join(destination, 'pages', `${slug}.mdx`), 'utf8')).not.toContain('MndReadingArticle')
  }
})


describe('site meta output', () => {
  const load = () => JSON.parse(fs.readFileSync(path.join(root, 'public', 'site-meta.json'), 'utf8'))
  const has_pages = () => {
    try { return load().pages.length > 0 } catch { return false }
  }

  test('test_site_meta_is_flat_pages_list', () => {
    const m = load()
    expect(Array.isArray(m.pages)).toBe(true)
    if (!has_pages()) return
    expect(m.pages.length).toBeGreaterThan(0)
  })

  test('test_site_meta_page_fields', () => {
    if (!has_pages()) return
    const page = load().pages.find(p => p.url === '/configure/configuration')
    expect(page).toMatchObject({ slug: 'configuration' })
    expect(page.metrics.word_count).toBeGreaterThan(0)
    expect(page.sections.map(s => s.name)).toContain('Settings')
    expect(Array.isArray(page.links)).toBe(true)
    expect(Array.isArray(page.related)).toBe(true)
    expect(page.facets).toMatchObject({ categories: expect.any(Array) })
  })

  test('test_pages_preserve_frontmatter', () => {
    for (const f of ['get-started/first-site.mdx', 'configure/configuration.mdx']) {
      const p = path.join(pages_dir(), f)
      if (!fs.existsSync(p)) return
      const content = fs.readFileSync(p, 'utf8')
      expect(content.startsWith('---\n')).toBe(true)
      expect(content).toContain('\n---\n')
    }
  })
})


describe('navtree naming', () => {
  test('test_nav_label_from_frontmatter_title', () => {
    const meta = JSON.parse(fs.readFileSync(path.join(pages_dir(), 'advanced/specifications', '_meta.json'), 'utf8'))
    expect(meta['page-metadata']).toBe('Page Metadata')
  })

  test('test_nav_label_fallback_slug_to_title', () => {
    expect(slug_to_title('my-page')).toBe('My Page')
    expect(slug_to_title('getting_started')).toBe('Getting Started')
  })
})


describe('norm_path', () => {
  test('test_norm_path_strips_slashes', () => {
    expect(norm_path('/updates/')).toBe('updates')
    expect(norm_path('/')).toBe('')
  })
})


test('test_pages_follow_the_sidebar_and_stacks_hold_their_sections', async () => {
  /** The page index is in nav order, folders in place; stacks.json has each page's sections. */
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mndsite-order-'))
  const content = path.join(root, 'content')
  fs.mkdirSync(path.join(content, 'guides'), { recursive: true })
  const write = (file, text) => fs.writeFileSync(path.join(content, file), text)
  write('about.md', '# About\n\n## Rules [#rules]\n\n| a | b |\n|---|---|\n\nOne `rule`, kept.\n\n### Inner\n\nDeep.\n')
  write('zebra.md', '# Zebra\n\n<div>\n\n## Fit\n\n</div>\n\nTogether.\n')
  write('guides/index.md', '# Guides\n')
  write('guides/b.md', '# B\n')
  write('guides/a.md', '# A\n')
  const config = { ...own_config(), nav_order: { '': ['zebra', 'guides'], guides: ['b'] }, nav_closed: ['/guides/'], content, root: path.join(root, 'out'), feed: null, rss: false, landing_page: '' }
  await ingest.run(config)
  const read = file => JSON.parse(fs.readFileSync(path.join(root, 'out/public', file), 'utf8'))
  expect(read('site-meta.json').pages.map(p => p.url)).toEqual(['/zebra', '/guides', '/guides/b', '/guides/a', '/about'])
  expect(read('../pages/_meta.json').guides).toEqual({ title: 'Guides', theme: { collapsed: true } })
  expect(read('stacks.json')['/about']).toEqual([{ title: 'Rules', text: 'One rule, kept.' }])
  expect(read('stacks.json')['/zebra']).toEqual([{ title: 'Fit', text: 'Together.' }])
  fs.rmSync(root, { recursive: true, force: true })
})
