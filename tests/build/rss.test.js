const fs = require('fs')
const os = require('os')
const path = require('path')
const { load_config } = require('../../scripts/config')
const { run } = require('../../scripts/ingest')

describe('static RSS feed', () => {
  let root
  let config_path

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'mndsite-rss-'))
    config_path = path.join(root, 'mndsite.yaml')
    fs.mkdirSync(path.join(root, 'posts', 'updates'), { recursive: true })
  })

  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true })
  })

  function configure(rss = 'rss:\n  site_url: https://example.org/project\n') {
    const feed = rss.includes('feed:\n') ? '' : 'feed:\n  path: /updates/\n  include: [updates/]\n'
    fs.writeFileSync(config_path, 'title: Updates & notes\ncontent: posts\n' + feed + rss)
    return { ...load_config(config_path), root }
  }

  function post(file, title, date, description, status) {
    const fields = [`title: "${title}"`, date && `date: ${date}`, description && `description: "${description}"`,
      status && `status: ${status}`].filter(Boolean)
    fs.writeFileSync(path.join(root, file), `---\n${fields.join('\n')}\n---\n\nFirst paragraph.\n`)
  }

  test('preserves an authored Browse page and links the generated list at a free route', async () => {
    fs.writeFileSync(path.join(root, 'posts/browse.md'),
      '---\ntitle: Authored Browse\n---\n\nFirst paragraph.\n\n## Details\n\nCase-sensitive identifier.\n')
    post('posts/hidden.md', 'Hidden keyword', null, null, 'draft')
    await run(configure())
    const metadata = JSON.parse(fs.readFileSync(path.join(root, 'public/site-meta.json'), 'utf8'))
    const index = JSON.parse(fs.readFileSync(path.join(root, 'public/search-index.json'), 'utf8'))
    expect(metadata.browse).toBe('/browse-pages')
    expect(metadata.pages.map(page => page.url)).toEqual(['/browse'])
    expect(metadata.recent_posts).toBeUndefined()
    expect(fs.readFileSync(path.join(root, 'pages/browse-pages.mdx'), 'utf8')).toContain('<Browse />')
    expect(Object.keys(index)).toEqual(['/browse'])
    expect(index['/browse']).toContain('Case-sensitive identifier')
  })

  test('the landing page can open the generated Feed route', async () => {
    post('posts/updates/new.md', 'New post', '2026-10-10')
    await run(configure('landing_page: /updates/\n'))
    expect(fs.readFileSync(path.join(root, 'pages/index.mdx'), 'utf8')).toContain('<AutoRedirect to="/updates/"')
    expect(fs.readFileSync(path.join(root, 'pages/updates/index.mdx'), 'utf8')).toContain('<PublishedFeed />')
  })

  test('rejects a missing landing page and protects authored root content', async () => {
    const config = configure('landing_page: /guide/\n')
    await expect(run(config)).rejects.toThrow(/landing_page.*unpublished route/)
    post('posts/index.md', 'Authored homepage')
    post('posts/guide.md', 'Guide')
    await expect(run(config)).rejects.toThrow(/landing_page.*authored homepage/)
  })

  test('a separate feed route selects directories and exact files for both outputs', async () => {
    post('posts/updates/new.md', 'Selected update', '2026-10-10', 'An authored post description.')
    post('posts/updates/notes.md', 'Undated note')
    post('posts/updates/draft.md', 'Draft update', '2026-10-14', null, 'draft')
    post('posts/guide.md', 'Selected guide', '2026-10-12')
    post('posts/reference.md', 'Reference', '2026-10-13')
    fs.mkdirSync(path.join(root, 'posts/updates-archive'))
    post('posts/updates-archive/old.md', 'Archive', '2026-10-11')
    await run(configure('feed:\n  path: /news/feed/\n  include: [updates/, guide.md]\n' +
      'rss:\n  site_url: https://example.org/project/\n'))

    const read = file => fs.readFileSync(path.join(root, file), 'utf8')
    expect(read('pages/news/feed.mdx')).toContain("import PublishedFeed from '../../components/feed/PublishedFeed'")
    expect(JSON.parse(read('pages/_meta.json')).news).toEqual({ display: 'children' })
    expect(JSON.parse(read('pages/news/_meta.json')).feed).toEqual({ display: 'hidden' })
    expect(JSON.parse(read('pages/updates/_meta.json')).notes).toBe('Undated note')
    const cards = JSON.parse(read('public/post-feed.json'))
    expect(cards.map(card => card.href)).toEqual(['/guide', '/updates/new'])
    expect(cards.map(card => card.summary)).toEqual(['First paragraph.', 'An authored post description.'])
    expect(JSON.parse(read('public/site-meta.json')).recent_posts).toEqual([
      { href: '/guide', name: 'Selected guide', date: '2026-10-12' },
      { href: '/updates/new', name: 'Selected update', date: '2026-10-10' },
    ])
    const rss = new DOMParser().parseFromString(read('public/rss.xml'), 'text/xml')
    expect(rss.querySelector('channel > link').textContent).toBe('https://example.org/project/news/feed/')
    expect([...rss.querySelectorAll('item > title')].map(title => title.textContent)).toEqual(cards.map(card => card.title))
  })

  test('exports ordered published summaries and permanent URLs, then removes disabled output', async () => {
    post('posts/updates/new.md', 'New & notable', '2026-10-10', 'A <B> summary')
    post('posts/updates/old.md', 'Old note', '2026-09-08')
    post('posts/updates/index.md', 'Updates index', '2026-10-12')
    post('posts/updates/undated.md', 'Undated')
    post('posts/other.md', 'Outside section', '2026-10-13')
    post('posts/updates/secret.md', 'Private draft', '2026-10-14', null, 'draft')
    const target = path.join(root, 'public', 'rss.xml')
    const config = configure()
    await run(config)

    function read_feed() {
      const xml = fs.readFileSync(target, 'utf8')
      const parsed = new DOMParser().parseFromString(xml, 'application/xml')
      expect(parsed.querySelector('parsererror')).toBeNull()
      return parsed
    }

    const parsed = read_feed()
    const items = [...parsed.querySelectorAll('item')]
    expect(items.map(item => item.querySelector('title').textContent)).toEqual(['New & notable', 'Old note'])
    expect(items.map(item => item.querySelector('description').textContent)).toEqual(['A <B> summary', 'First paragraph.'])
    expect(items[0].querySelector('pubDate').textContent).toBe('Sat, 10 Oct 2026 00:00:00 GMT')
    expect(parsed.getElementsByTagNameNS('http://www.w3.org/2005/Atom', 'link')[0].getAttribute('href'))
      .toBe('https://example.org/project/rss.xml')

    const guid = items[0].querySelector('guid').textContent
    expect(guid).toBe('https://example.org/project/updates/new/')
    post('posts/updates/new.md', 'Revised title', '2026-10-10')
    await run(config)
    expect(read_feed().querySelector('item guid').textContent).toBe(guid)

    await run(configure('rss: false\n'))
    expect(fs.existsSync(target)).toBe(false)
  })

  test('rejects a relative public site URL', () => {
    expect(() => configure('rss:\n  site_url: /project/\n')).toThrow('rss.site_url')
  })

  test('omits draft status pages from public output and restores their URLs when republished', async () => {
    post('posts/updates/new.md', 'Draft update', '2026-10-10', null, 'draft')
    post('posts/updates/old.md', 'Other update', '2026-09-08')
    const rss = 'rss:\n  site_url: https://example.org/project/\n'
    const read = name => fs.readFileSync(path.join(root, 'public', name), 'utf8')
    const page = path.join(root, 'pages', 'updates', 'new.mdx')
    await run(configure(rss))
    expect(fs.existsSync(path.join(root, 'posts', 'updates', 'new.md'))).toBe(true)
    expect(fs.existsSync(page)).toBe(false)
    for (const file of ['rss.xml', 'site-meta.json']) {
      expect(read(file)).toContain('Other update')
      expect(read(file)).not.toContain('Draft update')
    }

    post('posts/updates/new.md', 'Draft update', '2026-10-10')
    await run(configure(rss))
    expect(fs.existsSync(page)).toBe(true)
    expect(read('rss.xml')).toContain('<guid isPermaLink="true">https://example.org/project/updates/new/</guid>')
  })

  test('uses the RSS selection in the section index and preserves an authored introduction', async () => {
    post('posts/updates/new.md', 'Published update', '2026-10-10')
    post('posts/updates/secret.md', 'Private draft', '2026-10-14', null, 'Draft')
    const source = path.join(root, 'posts', 'updates', 'new.md')
    fs.writeFileSync(source, fs.readFileSync(source, 'utf8').replace(
      '\n---\n', '\nsite: Field Notes\nstatus: Published\ntags: [design]\ncover:\n  url: ../_assets/cover.jpg\n  alt: Trail map\nformat: Essay\n---\n'
    ))
    const config = configure('rss:\n  site_url: https://example.org/project/\n' +
      'frontmatter:\n  facets:\n    format:\n      key: format\n      label: Format\n      color: teal\n')
    const output = path.join(root, 'pages', 'updates', 'index.mdx')
    await run(config)
    expect(fs.readFileSync(path.join(root, 'pages', 'index.mdx'), 'utf8')).toContain('to="/updates/"')
    expect(fs.readFileSync(output, 'utf8')).toContain('# Recent Posts')
    expect(fs.readFileSync(output, 'utf8')).toContain('<PublishedFeed />')
    expect(JSON.parse(fs.readFileSync(path.join(root, 'public', 'post-feed.json'), 'utf8')))
      .toEqual([expect.objectContaining({
        title: 'Published update', body: 'First paragraph.\n', href: '/updates/new', site: 'Field Notes',
        cover: { url: '../_assets/cover.jpg', alt: 'Trail map' },
        facets: expect.arrayContaining([
          expect.objectContaining({ name: 'status', values: ['Published'] }),
          expect.objectContaining({ name: 'tags', values: ['design'] }),
          expect.objectContaining({ name: 'format', hue: 190, values: ['Essay'] }),
        ]),
      })])
    post('posts/updates/index.md', 'Authored introduction')
    await run(config)
    expect(fs.readFileSync(output, 'utf8')).toContain('Authored introduction')
    expect(fs.readFileSync(output, 'utf8')).toContain('<PublishedFeed />')
  })

  test('writes a JSON Feed with bodies, tags, and links, and a blogroll from feeds.yaml', async () => {
    post('posts/updates/new.md', 'Linked update', '2026-10-10', 'Summary text')
    const source = path.join(root, 'posts', 'updates', 'new.md')
    fs.writeFileSync(source, fs.readFileSync(source, 'utf8').replace('\n---\n',
      '\ntags: [Design]\nsources:\n  - url: https://example.com/talk\n    audio_url: https://cdn.example.com/talk.mp3\n---\n'))
    fs.writeFileSync(path.join(root, 'feeds.yaml'),
      'feeds:\n  - name: Friend & Co\n    url: https://friend.example/feed.xml\n  - name: Broken\n    url: not a url\n')
    await run(configure())

    const read = file => fs.readFileSync(path.join(root, 'public', file), 'utf8')
    const feed = JSON.parse(read('feed.json'))
    expect(feed).toMatchObject({
      version: 'https://jsonfeed.org/version/1.1', feed_url: 'https://example.org/project/feed.json',
      _source: { blogroll: 'https://example.org/project/feeds.opml' },
    })
    expect(feed.items).toEqual([{
      id: 'https://example.org/project/updates/new/', url: 'https://example.org/project/updates/new/',
      external_url: 'https://example.com/talk', title: 'Linked update', summary: 'Summary text',
      content_text: 'First paragraph.\n', date_published: '2026-10-10T00:00:00.000Z', tags: ['design'],
      attachments: [{ url: 'https://cdn.example.com/talk.mp3', mime_type: 'audio/mpeg' }],
    }])
    const opml = new DOMParser().parseFromString(read('feeds.opml'), 'application/xml')
    expect([...opml.querySelectorAll('outline')].map(item => [item.getAttribute('text'), item.getAttribute('xmlUrl')]))
      .toEqual([['Friend & Co', 'https://friend.example/feed.xml']])
    const rss = new DOMParser().parseFromString(read('rss.xml'), 'application/xml')
    expect(rss.getElementsByTagNameNS('http://source.scripting.com/', 'blogroll')[0].textContent)
      .toBe('https://example.org/project/feeds.opml')

    fs.rmSync(path.join(root, 'feeds.yaml'))
    await run(configure())
    expect(fs.existsSync(path.join(root, 'public', 'feeds.opml'))).toBe(false)
    expect(JSON.parse(read('feed.json'))._source).toBeUndefined()
    await run(configure(''))
    expect(fs.existsSync(path.join(root, 'public', 'feed.json'))).toBe(false)
  })
})
