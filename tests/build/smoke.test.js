const fs   = require('fs')
const path = require('path')

const OUT = path.join(__dirname, '../../dist')


test('test_build_out_dir_exists', () => {
  expect(fs.existsSync(OUT)).toBe(true)
})

test('the logo leads to the home page, and a page that moved is still found', () => {
  const html = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8')
  const page = new DOMParser().parseFromString(html, 'text/html')
  const base = JSON.parse(page.getElementById('__NEXT_DATA__').textContent).assetPrefix || ''
  expect(page.querySelector('.site-logo').closest('a').getAttribute('href')).toBe(base + '/')
  expect(page.querySelector('.navbar-icons > :first-child').getAttribute('href')).toBe('https://mndspace.io/hub/')
  expect(page.querySelector('.site-footer-credit').getAttribute('href')).toBe('https://mndspace.io/')
  expect(fs.readFileSync(path.join(OUT, 'about/index.html'), 'utf8')).toContain('url=../')
})

test('test_build_assets_copied', () => {
  expect(fs.existsSync(path.join(OUT, '_assets', 'example.svg'))).toBe(true)
})

test('published documentation links to the exported Feed page and current repository', () => {
  const read = file => new DOMParser().parseFromString(
    fs.readFileSync(path.join(OUT, file), 'utf8'), 'text/html'
  )
  const home = read('index.html')
  const updates = read('updates/index.html')
  const base = JSON.parse(home.getElementById('__NEXT_DATA__').textContent).assetPrefix || ''
  const logo = home.querySelector('nav .site-logo')
  expect(logo.textContent).toBe('MndSite')
  expect(logo.querySelector('.site-icon-mask').getAttribute('style')).toContain(`url("${base}/assets/mnd.svg")`)
  expect(home.querySelector('head link[rel="icon"]').getAttribute('href')).toBe(base + '/assets/mnd.svg')
  expect(fs.existsSync(path.join(OUT, 'assets/mnd.svg'))).toBe(true)
  const feed = home.querySelector('nav a[aria-label="Recent posts"]')
  expect(feed.getAttribute('href')).toBe(base + '/updates/')
  expect(feed.querySelector('svg')).not.toBeNull()
  expect(feed.textContent.trim()).toBe('')
  expect(updates.querySelector('main h1').textContent).toBe('Recent Posts')
  // The navbar's box and the phone menu's, as on any page
  expect(updates.querySelectorAll('input[type="search"]')).toHaveLength(2)
  expect(updates.querySelector('nav input[aria-label="Search all sites"]').form.getAttribute('action'))
    .toBe(base + '/browse/')
  expect(home.querySelector('nav a[type="application/rss+xml"]')).toBeNull()
  const rss = updates.querySelector('.nextra-toc .mnd-block a[type="application/rss+xml"]')
  expect(updates.querySelector('main .nx-border-t a[title]')).toBeNull()
  expect(read('updates/welcome/index.html').querySelector('main .nx-border-t a[title]')).not.toBeNull()
  expect(read('get-started/first-site/index.html').querySelector('main .nx-border-t a[title]')).not.toBeNull()
  expect([...updates.querySelectorAll('.nextra-sidebar-container a[href*="/updates/"]')].map(a => a.textContent))
    .toEqual(['Publishing Updates', 'Welcome'])
  expect(rss.querySelector('span').firstChild.textContent).toBe('Subscribe via RSS')
  expect(rss.getAttribute('href')).toBe('https://kotulc.github.io/mndsite/rss.xml')
  expect(fs.existsSync(path.join(OUT, 'rss.xml'))).toBe(true)
  const posts = JSON.parse(fs.readFileSync(path.join(OUT, 'post-feed.json'), 'utf8'))
  const cards = [...updates.querySelectorAll('.published-feed .mnd-feed-entry')]
  expect(cards.map(card => card.getAttribute('href'))).toEqual(posts.map(post => base + post.href + '/'))
  expect(cards.map(card => card.querySelector('.mnd-feed-search-excerpt').textContent))
    .toEqual(posts.map(post => post.summary))
  expect(updates.querySelector('a[aria-label="GitHub repository"]').getAttribute('href'))
    .toBe('https://github.com/kotulc/mndsite')
  const specification = read('advanced/specifications/specification/index.html')
  for (const link of specification.querySelectorAll('a[href]')) {
    expect(link.getAttribute('href')).not.toMatch(/(?:nlp-mn?dsite|\/\.\.\.(?:\/|$))/i)
  }
})

test('article search and labels link to the published page results', () => {
  const meta = JSON.parse(fs.readFileSync(path.join(OUT, 'site-meta.json'), 'utf8'))
  const parse = file => new DOMParser().parseFromString(fs.readFileSync(path.join(OUT, file), 'utf8'), 'text/html')
  const article = parse('get-started/introduction/index.html')
  const base = JSON.parse(article.getElementById('__NEXT_DATA__').textContent).assetPrefix || ''
  const link = meta.browse === '/' ? base + '/' : base + meta.browse + '/'
  expect(article.querySelector('nav input[aria-label="Search all sites"]').form.getAttribute('action')).toBe(link)
  expect(article.querySelector('.tag-list a.chip-tags').getAttribute('href')).toContain((meta.browse === '/' ? base + '/?' : link + '?'))
  const listingPath = meta.browse === '/' ? 'index.html' : meta.browse.slice(1) + '/index.html'
  const listing = parse(listingPath)
  expect(listing.querySelector('main h1').textContent).toBe('Pages')
  expect(listing.title).toMatch(/^Pages/)
  expect(listing.querySelectorAll('input[type="search"]')).toHaveLength(1)
  expect(listing.querySelector('.nextra-nav-container input[type="search"]')).not.toBeNull()
  // The docs are in a network, so the sites a search covers are beside its pages
  expect(listing.querySelector('.nextra-sidebar-container .feed-site').textContent).toMatch(/^All sites/)
  const results = [...listing.querySelectorAll('.browse-result > a')]
  expect(results).toHaveLength(meta.pages.length)
  expect(results.some(link => link.querySelector('.mnd-feed-title').textContent === 'Roadmap')).toBe(false)
})

test('exported Contents links resolve to the rendered headings', () => {
  const html = fs.readFileSync(path.join(OUT, 'get-started/introduction/index.html'), 'utf8')
  const page = new DOMParser().parseFromString(html, 'text/html')
  const toc = page.querySelector('.nextra-toc')
  expect(toc).not.toBeNull()
  expect([...toc.querySelectorAll('.mnd-block-name')].slice(0, 2).map(name => name.textContent))
    .toEqual(['Description', 'Sections'])
  expect(page.querySelector('.nextra-menu-desktop a[href^="#"]')).toBeNull()
  const links = toc.querySelectorAll('a[href^="#"]')
  expect(links.length).toBeGreaterThan(0)
  for (const link of links) expect(page.getElementById(link.hash.slice(1))).not.toBeNull()
})

test('the article sidebar shows activity and related pages above the footer', () => {
  const html = fs.readFileSync(path.join(OUT, 'configure/configuration/index.html'), 'utf8')
  const page = new DOMParser().parseFromString(html, 'text/html')
  const blocks = [...page.querySelectorAll('.nextra-toc .mnd-block')]
  expect(blocks.map(block => block.querySelector('.mnd-block-name').textContent))
    .toEqual(['Description', 'Sections', 'Activity', 'Related'])
  const relatedLinks = [...blocks[3].querySelectorAll('a')].map(link => ({
    text: link.querySelector('span').textContent,
    href: link.getAttribute('href'),
  }))
  expect(relatedLinks).toEqual(expect.arrayContaining([
    { text: expect.stringMatching(/changelog/i), href: 'https://github.com/kotulc/mndsite/blob/main/CHANGELOG.md' },
    { text: 'MndSite on GitHub', href: 'https://github.com/kotulc/mndsite' },
  ]))
  expect([...blocks[2].querySelectorAll('a')].map(link => link.querySelector('span').firstChild.textContent))
    .toEqual(['Publishing Updates', 'Welcome'])
  expect(page.querySelector('.support-banner')).toBeNull()
  const footerIcon = page.querySelector('footer .site-footer-icon.site-icon-mask')
  const base = JSON.parse(page.getElementById('__NEXT_DATA__').textContent).assetPrefix || ''
  expect(footerIcon.getAttribute('style')).toContain(`url("${base}/assets/mnd.svg")`)
})

test('reading cards keep article content, navigation, and search anchors in sync', () => {
  const html = fs.readFileSync(path.join(OUT, 'advanced/content-pipeline/index.html'), 'utf8')
  const page = new DOMParser().parseFromString(html, 'text/html')
  const cards = [...page.querySelectorAll('details[data-reading-card]')]
  const ids = cards.map(card => card.dataset.readingCard)
  const search = JSON.parse(fs.readFileSync(path.join(OUT, 'search-index.json'), 'utf8'))
  const entry = search['/advanced/content-pipeline']
  expect(ids).toEqual(['pipeline-workflow', 'running-ingest', 'what-ingest-does',
    'source-layout-rules', 'cross-project-contract'])
  expect(entry.cards.map(card => card.id)).toEqual(ids)
  expect(page.querySelector('.reading-controls button').textContent).toBe('Expand sections')
  const hint = page.querySelector('.reading-continue')
  expect(hint.textContent).toBe('[Continue reading]')
  expect(hint.previousElementSibling.textContent).toBe('Running ingest')
  expect(hint.closest('details')).toBe(cards[1])
  expect(ids.every(id => page.querySelector(`.nextra-toc a[href="#${id}"]`))).toBe(true)
  expect(cards.every((card, index) => card.querySelector('summary') === page.getElementById(ids[index]))).toBe(true)
  expect(cards[0].contains(page.getElementById('mndsite-owns'))).toBe(true)
  expect(cards[1].textContent).toContain('npm run ingest')
  expect(page.querySelector('.reading-article .reading-card-links')).toBeNull()
  expect([...page.querySelectorAll('main > .nx-border-t > a[title]')].map(link => link.title))
    .toEqual(['Site Projects', 'Spec Format'])
  expect(entry.cards[1].text).toContain('npm run ingest')
  expect(typeof search['/get-started/features']).toBe('string')
})

test.each([
  ['advanced/content-pipeline', 'pipeline-workflow'],
  ['configure/configuration', 'navigation-order'],
  ['customize/components', 'component-reference'],
])('only the first reading card starts open on /%s', (route, first) => {
  const html = fs.readFileSync(path.join(OUT, route, 'index.html'), 'utf8')
  const page = new DOMParser().parseFromString(html, 'text/html')
  const open = [...page.querySelectorAll('.reading-card-list details[open]')]
  expect(open.map(card => card.dataset.readingCard)).toEqual([first])
})

test('pages opt in to cards and the Components pilot also folds H3', () => {
  const parse = route => new DOMParser().parseFromString(
    fs.readFileSync(path.join(OUT, route, 'index.html'), 'utf8'), 'text/html',
  )
  const search = JSON.parse(fs.readFileSync(path.join(OUT, 'search-index.json'), 'utf8'))
  const home = parse('')
  const components = parse('customize/components')
  const child = components.getElementById('taglist')
  const details = child.closest('details')

  expect(home.querySelector('.reading-article')).toBeNull()
  expect(parse('get-started/features').querySelector('.reading-article')).toBeNull()
  expect(details.classList.contains('reading-subsection')).toBe(true)
  expect(details.parentElement.closest('details').dataset.readingCard).toBe('component-reference')
  expect(search['/customize/components'].cards.find(card => card.id === 'taglist').parents)
    .toEqual(['Component reference'])
  expect(components.querySelectorAll('#taglist')).toHaveLength(1)
})
