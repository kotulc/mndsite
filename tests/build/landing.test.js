/** Landing pages: `layout: landing` through ingest, and the navbar's text links. */
const fs   = require('fs')
const os   = require('os')
const path = require('path')

const ingest = require('../../scripts/ingest')
const { load_config } = require('../../scripts/config')


let root
beforeEach(() => { root = fs.mkdtempSync(path.join(os.tmpdir(), 'mndsite-landing-')) })
afterEach(() => { fs.rmSync(root, { recursive: true, force: true }) })

function site(yaml, pages = {}) {
  /** Write a small site and load its config. */
  fs.mkdirSync(path.join(root, 'docs'), { recursive: true })
  for (const [name, text] of Object.entries(pages)) fs.writeFileSync(path.join(root, 'docs', name), text)
  const file = path.join(root, 'mndsite.yaml')
  fs.writeFileSync(file, yaml)
  return load_config(file)
}


test('test_landing_page_is_emitted_raw_without_reading_cards', async () => {
  const config = site('title: t\nreading_cards: { max_depth: 2 }\n', {
    'index.mdx': '---\ntitle: Home\nlayout: landing\n---\n\n## One\n\nWords.\n',
    'about.md': '---\ntitle: About\n---\n\n## One\n\nWords.\n',
  })
  const out = path.join(root, 'out')
  await ingest.run({ ...config, root: out })

  const home = fs.readFileSync(path.join(out, 'pages/index.mdx'), 'utf8')
  expect(home).toMatch(/^layout: raw$/m)
  expect(home).not.toContain('ReadingArticle')
  expect(fs.readFileSync(path.join(out, 'pages/about.mdx'), 'utf8')).toContain('ReadingArticle')
  const meta = JSON.parse(fs.readFileSync(path.join(out, 'public/site-meta.json'), 'utf8'))
  expect(meta.pages.map(page => page.url)).toEqual(['/', '/about'])
})

test('test_navbar_takes_text_links_among_its_icons', () => {
  const config = site('title: t\ndisplay:\n  navbar: [{ title: Blog, url: /blog/ }, theme]\n')
  expect(config.display.navbar).toEqual([{ name: 'Blog', href: '/blog/' }, 'theme'])
})

test('test_navbar_link_needs_a_title_and_a_safe_url', () => {
  expect(() => site('title: t\ndisplay:\n  navbar: [{ url: /blog/ }]\n')).toThrow(/display\.navbar\[0\]/)
  expect(() => site('title: t\ndisplay:\n  navbar: [{ title: x, url: "javascript:1" }]\n')).toThrow(/display\.navbar\[0\]/)
  expect(() => site('title: t\ndisplay:\n  header: [{ title: x, url: /x/ }]\n')).toThrow(/display\.header/)
})
