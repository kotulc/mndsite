/** Ordinary Markdown, notebooks and photos, as other tools write them, become pages without a change to them. */
const fs = require('fs')
const os = require('os')
const path = require('path')
const { load_config } = require('../../scripts/config')
const { run } = require('../../scripts/ingest')
const { notebook_markdown } = require('../../scripts/notebook')
const { sound } = require('../../scripts/picture')
const { mdx_ready, plain_markdown } = require('../../scripts/plain')

let dir
const put = (file, text) => { fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true }); fs.writeFileSync(path.join(dir, file), text) }
const got = file => fs.readFileSync(path.join(dir, 'out', file), 'utf8')
const build = config => { put('mndsite.yaml', `title: Shop\n${config ?? ''}`); return run({ ...load_config(path.join(dir, 'mndsite.yaml')), root: path.join(dir, 'out') }) }

beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mndsite-plain-')); jest.spyOn(console, 'log').mockImplementation(() => {}); jest.spyOn(console, 'warn').mockImplementation(() => {}) })
afterEach(() => { jest.restoreAllMocks(); fs.rmSync(dir, { recursive: true, force: true }) })


test('test_pictures_and_files_beside_a_page_are_published_with_it', async () => {
  put('docs/index.md', '# Hi\n\n![Shop](/images/shop.png)\n\n[Hours](notes/hours.md#open) and [prices](notes/prices.pdf)\n')
  put('docs/images/shop.png', 'shop')
  put('docs/notes/hours.md', '---\ntitle: Hours\ncover: ../images/shop.png\ndate: 2026-01-02\n---\n\n![](pic one.png)\n![A door](images/door.JPG)\n![Gone](gone.png)\n\n`![](as-written.png)`\n')
  put('docs/notes/images/door.JPG', 'door')
  put('docs/notes/prices.pdf', 'pdf')
  await build()
  const [home, hours] = [got('pages/index.mdx'), got('pages/notes/hours.mdx')]
  expect(home).toContain('![Shop](/_assets/pages/images/shop.png)')
  expect(home).toContain('[Hours](/notes/hours/#open) and [prices](/_assets/pages/notes/prices.pdf)')
  expect(hours).toContain('![A door](/_assets/pages/notes/images/door.jpg)')
  // One that is not there is a broken picture, and said, not a broken site
  expect(hours).toContain('<img src="gone.png" alt="Gone" />')
  expect(console.warn.mock.calls.flat().join('\n')).toContain('no picture at gone.png')
  expect(hours).toContain('`![](as-written.png)`')
  expect(got('public/_assets/pages/notes/images/door.jpg')).toBe('door')
  expect(JSON.parse(got('public/site-meta.json')).pages.find(p => p.url === '/notes/hours').cover.url).toBe('/_assets/pages/images/shop.png')
})

test('test_what_a_tool_keeps_to_itself_is_no_page', async () => {
  put('index.md', '# Hi\n')
  put('.cache/a.md', '# No\n')
  put('node_modules/x/readme.md', '# No\n')
  await build('content: .')
  expect(JSON.parse(got('public/site-meta.json')).pages.map(p => p.url)).toEqual(['/'])
})

test('test_html_and_signs_that_mdx_refuses_are_written_as_it_wants_them', () => {
  const ready = text => mdx_ready(text)
  expect(ready('a<br>b, x < 3 and <140 lbs')).toBe('a<br />b, x &lt; 3 and &lt;140 lbs')
  expect(ready('<div class="a" style="max-width:10px; color: red">x</div>')).toBe('<div className="a" style={{"maxWidth": "10px", "color": "red"}}>x</div>')
  expect(ready('<https://a.test/b> <me@a.test>')).toBe('[https://a.test/b](https://a.test/b) [me@a.test](mailto:me@a.test)')
  expect(ready('Hi\n{: .note}\n')).toBe('Hi\n\n')
  expect(ready('![A](/_assets/a.png "What it is")')).toContain('<figcaption>{"What it is"}</figcaption>')
  const row = ready('Hi\n\n![A](/a.png "One")\n![B](/b.png "Two")\n\nBye')
  expect(row).toMatch(/^Hi\n\n<div className="site-pictures">\n\n<figure[\s\S]*"One"[\s\S]*<figure[\s\S]*"Two"[\s\S]*<\/figure>\s*<\/div>\n\n?Bye$/)
  expect(ready('![A](/a.png)\n![B](/b.png)')).toBe('![A](/a.png)\n![B](/b.png)')
  expect(ready('![A](/_assets/a.svg "inline")')).toBe('![A](/_assets/a.svg "inline")')
  expect(ready('```html\n<br>\n```\n')).toBe('```html\n<br>\n```\n')
  // A page written as MDX says these itself
  expect(mdx_ready('{a < 3}', { html: false })).toBe('{a < 3}')
  const plain = text => plain_markdown(text, 'a.md', src => src)
  expect(plain('A <!-- not\nthis --> B')).toBe('A  B')
  expect(plain('https://www.youtube.com/watch?v=-Q\\_3v')).toBe('```video\nurl: https://www.youtube.com/watch?v=-Q_3v\n```')
  expect(plain('See https://youtu.be/abc now')).toBe('See https://youtu.be/abc now')
})

test('test_a_notebook_is_a_page_with_its_code_tables_and_pictures', async () => {
  const cell = (source, outputs, tags) => ({ cell_type: outputs ? 'code' : 'markdown', source, ...(outputs && { outputs }), metadata: { tags } })
  const cells = [{ cell_type: 'raw', source: '---\ntitle: Houses\ndate: 2026-02-03\ntags: [plots]\n---' }, cell('# Houses\n\nPrices by year.'),
    cell(['x = 1\n', 'plot(x)'], [{ output_type: 'display_data', data: { 'image/png': Buffer.from('png').toString('base64'), 'text/plain': '<Figure size 1x1>' } }]),
    cell('df', [{ output_type: 'execute_result', data: { 'text/html': '<table><tr><th></th><th>price</th></tr><tr><th>0</th><td>1 &lt; 2</td></tr></table>', 'text/plain': 'price' } }]),
    cell('print(2)', [{ output_type: 'stream', name: 'stdout', text: '2\n' }, { output_type: 'stream', name: 'stderr', text: 'warned' }], ['remove-input']), cell('secret', [], ['remove_cell'])]
  put('docs/index.md', '# Hi\n')
  put('docs/notes/houses.ipynb', JSON.stringify({ cells, metadata: { language_info: { name: 'python' } } }))
  await build('feed: { path: /feed/, include: [notes/] }')
  const page = got('pages/notes/houses.mdx')
  expect(page).toContain('title: "Houses"')
  expect(page).toContain('```python\nx = 1\nplot(x)\n```\n\n![](/_assets/pages/notes/houses/3-1.png)')
  expect(page).toContain('| 0 | 1 &lt; 2 |')
  expect(page).toContain('```text\n2\n```')
  expect(page).not.toMatch(/print\(2\)|secret|warned|Figure size/)
  expect(got('public/_assets/pages/notes/houses/3-1.png')).toBe('png')
  const { pages } = JSON.parse(got('public/site-meta.json'))
  expect(pages.find(p => p.url === '/notes/houses')).toMatchObject({ published: '2026-02-03', shows: ['image', 'code'] })
  expect(JSON.parse(got('public/post-feed.json'))[0].title).toBe('Houses')
  expect(notebook_markdown(JSON.stringify({ cells: [cell('a', [{ output_type: 'execute_result', data: { 'text/plain': 'Figure({\n})' } }])] }))).toBe('```python\na\n```\n')
})

test('test_a_photo_with_no_way_up_is_given_the_usual_one', () => {
  const photo = way => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0, 34]), Buffer.from('Exif\0\0II*\0\x08\0\0\0\x01\0', 'latin1'), Buffer.from([0x12, 1, 3, 0, 1, 0, 0, 0, way, 0, 0, 0, 0, 0, 0, 0]), Buffer.from([0xff, 0xda, 0, 0])])
  expect(sound(photo(0)).equals(photo(1))).toBe(true)
  const kept = photo(6)
  expect(sound(kept)).toBe(kept)
  expect(sound(Buffer.from('not a photo')).toString()).toBe('not a photo')
})

test('test_the_feed_can_be_the_front_page_with_a_banner_and_old_addresses_lead_on', async () => {
  put('docs/index.md', '---\ntitle: Shop\nbanner:\n  image: images/wheel.png\n  lines: [Strong., Light.]\n  note: "[Pick two]"\n---\n\nHello.\n')
  put('docs/images/wheel.png', 'wheel')
  put('docs/posts/one.md', '---\ntitle: One\ndate: 2026-01-01\n---\n\nOne.\n')
  put('look/b.css', '.b { color: red }')
  put('look/a.css', '.a { color: red }')
  const { moved } = await build('feed: { path: /, include: [posts/] }\nmoved: { /studies/a/: "https://a.test/studies/a/", /old/: /posts/one/ }\nstyles: ./look\nprofile: { name: Me, email: me@shop.test, pages: /posts/, links: [{ title: Pictures, url: "https://www.instagram.com/shop/" }], groups: [{ title: Shops, links: [{ title: Two, url: "https://two.test/", icon: "https://two.test/a.svg" }] }] }')
  const home = got('pages/index.mdx')
  expect(home).toMatch(/Hello\.[\s\S]*<PublishedFeed \/>/)
  expect(JSON.parse(got('public/site-meta.json')).pages.find(p => p.url === '/').banner).toEqual({ image: '/_assets/pages/images/wheel.png', alt: '', lines: ['Strong.', 'Light.'], note: '[Pick two]' })
  expect(moved).toEqual([['studies/a', 'https://a.test/studies/a/'], ['old', '/posts/one']])
  expect(got('site-styles/_all.css')).toBe("@import './a.css';\n@import './b.css';\n")
  expect(load_config(path.join(dir, 'mndsite.yaml')).profile).toMatchObject({ name: 'Me', pages: ['posts'], links: [{ title: 'Pictures', url: 'https://www.instagram.com/shop/', icon: 'instagram' }], groups: [{ title: 'Shops', links: [{ title: 'Two', url: 'https://two.test/', icon: 'https://two.test/a.svg' }] }] })
})

test('test_settings_that_cannot_be_say_so', async () => {
  put('docs/index.md', '# Hi\n')
  expect(() => build('styles: ./nowhere')).toThrow(/'styles' must be a folder/)
  expect(() => build('moved: { /a/: nowhere }')).toThrow(/'moved' leads from/)
  expect(() => build('profile: { email: nobody }')).toThrow(/email address/)
  expect(() => build('profile: { photo: /a.jpg }')).toThrow(/not 'photo'/)
  expect(() => build('profile: { groups: [{ title: Empty }] }')).toThrow(/groups\[0\]' needs a title and its links/)
  expect(() => build('profile: { links: [{ title: A, url: /a/, icon: star }] }')).toThrow(/links\[0\]' needs/)
  await expect(build('profile: { pages: [gone] }')).rejects.toThrow(/lists 'gone'/)
})


test('test_a_title_kept_in_the_frontmatter_alone_opens_the_page', async () => {
  put('docs/index.md', '---\ntitle: Home\n---\n\nWelcome\n')
  put('docs/a.md', '---\ntitle: "Not [to] buy: *this*"\n---\n\nText\n\n```sh\n# a comment\n```\n')
  put('docs/b.md', '---\ntitle: Other\n---\n\n# Its own\n')
  await build()
  expect(got('pages/a.mdx')).toContain('\n# Not \\[to\\] buy: \\*this\\*\nText')
  expect(got('pages/b.mdx')).not.toContain('# Other')
  expect(got('pages/index.mdx')).not.toContain('# Home')
})
