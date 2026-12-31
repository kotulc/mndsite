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


describe('landing pages written in Markdown', () => {
  const HOME = ['---', 'title: Home', 'layout: landing', 'sections: home/Landing', 'parts: [_parts/more.md]', '---', '',
    '# Welcome', '', 'Hello.', '', '```section', 'shape: loose', '```', '', '## One [#first]', '', 'Words.', '',
    '```md', '## Not a section', '```'].join('\n')

  async function build(home, more) {
    fs.mkdirSync(path.join(root, 'docs/_parts'), { recursive: true })
    if (more != null) fs.writeFileSync(path.join(root, 'docs/_parts/more.md'), more)
    const config = site('title: t\n', { 'index.md': home })
    await ingest.run({ ...config, root: path.join(root, 'out') })
    const read = file => fs.readFileSync(path.join(root, 'out', file), 'utf8')
    return { page: read('pages/index.mdx'), read }
  }

  test('test_sections_reach_the_component_with_their_settings', async () => {
    const { page, read } = await build(HOME, "---\ntitle: x\n---\nimport Deck from '@site/Deck'\n\n## Two\n\n```section\nkind: gallery\nlimit: 3\n```\n")
    expect(page).toContain("import LandingSections from '@site/home/Landing'\nimport Deck from '@site/Deck'")
    expect(page).toContain('sections={[{"shape":"loose","title":"Welcome"},{"title":"One"},{"kind":"gallery","limit":3,"title":"Two"}]}')
    expect(page.match(/^<div>$/gm)).toHaveLength(3)
    expect(page).toContain('## Not a section')
    expect(page).not.toContain('```section')

    // The parts are read as the page's own words, and are no page of their own
    const pages = JSON.parse(read('public/site-meta.json')).pages
    expect(pages.map(p => p.url)).toEqual(['/'])
    expect(pages[0].sections.map(s => s.name)).toEqual(['One', 'Two'])
    expect(read('public/search-index.json')).not.toContain('gallery')
    expect(JSON.parse(read('public/stacks.json'))['/'].map(s => s.title)).toEqual(['One', 'Two'])
  })

  test('test_landing_problems_name_their_place', async () => {
    await expect(build(HOME)).rejects.toThrow(/index\.md: no part '_parts\/more\.md'/)
    await expect(build(HOME, '## Two\n\n```section\na: [\n```\n')).rejects.toThrow(/index\.md: 'Two':/)
    await expect(build(HOME, '## Two\n\n```section\njust words\n```\n')).rejects.toThrow(/'Two': a section block holds/)
    await expect(build(HOME.replace('home/Landing', '"../x"'), '')).rejects.toThrow(/'sections' names a component/)
  })
})


describe('theme.tokens', () => {
  const { token_css } = require('../../scripts/theme')

  test('test_tokens_become_css_for_their_theme', () => {
    const { tokens } = site('title: t\ntheme:\n  tokens:\n    dark: { ground: "#0b0d10" }\n    all: { radius: 2px }\n').theme
    expect(token_css(tokens)).toBe('html:root:root{--mnd-radius:2px}html:root[data-theme="dark"]{--mnd-ground:#0b0d10}')
    expect(token_css(undefined)).toBe('')
  })

  test('test_bad_tokens_fail_the_build', () => {
    const tokens = text => () => site(`title: t\ntheme:\n  tokens:\n    ${text}\n`)
    expect(tokens('dusk: { ink: red }')).toThrow(/unknown theme 'dusk'/)
    expect(tokens('dark: { inc: red }')).toThrow(/unknown token 'inc'/)
    expect(tokens('dark: { ink: "red;}" }')).toThrow(/must be a CSS value/)
    expect(tokens('dark: { ink: }')).toThrow(/must be a CSS value/)
  })
})


describe('app pages', () => {
  async function build(page) {
    const config = site('title: t\nreading_cards: { max_depth: 2 }\n', { 'open.md': page })
    await ingest.run({ ...config, root: path.join(root, 'out') })
    return fs.readFileSync(path.join(root, 'out/pages/open.mdx'), 'utf8')
  }

  test('test_an_app_page_is_its_app_alone', async () => {
    const page = await build('---\ntitle: The "app"\nlayout: app\napp: /assets/app/\n---\n\n# The app\n')
    expect(page).toMatch(/^layout: raw$/m)
    expect(page).toContain('<AppFrame src={"/assets/app/"} title={"The \\"app\\""} />')
    expect(page).toMatch(/^import AppFrame from ".*components\/AppFrame"$/m)
    expect(page).not.toContain('site-app-words')
    expect(page).not.toContain('ReadingArticle')
  })

  test('test_an_app_pages_words_follow_the_app', async () => {
    const page = await build('---\ntitle: App\nlayout: app\napp: /assets/app/\n---\n\n# App\n\nSome words.\n')
    expect(page.indexOf('Some words.')).toBeGreaterThan(page.indexOf('<AppFrame'))
    expect(page).not.toMatch(/^# App$/m)
  })

  test('test_an_app_page_needs_an_address_in_the_site', async () => {
    await expect(build('---\ntitle: App\nlayout: app\n---\n')).rejects.toThrow(/open\.md: 'layout: app' needs 'app'/)
    await expect(build('---\ntitle: App\nlayout: app\napp: //evil.example/\n---\n')).rejects.toThrow(/needs 'app'/)
  })
})

test('links to a mirrored site go to its copy, and code is left as written', async () => {
  const config = site('title: t\nmirrors: { "https://a.org/shop/": "http://localhost:1/shop/" }\n', {
    'index.md': '# Home\n\n[Shop](https://a.org/shop/app/) and [others](https://a.org/other/)\n\n```app\nopen: https://a.org/shop/app/\ntitle: Shop\n```\n\nRead `https://a.org/shop/`.\n\n```yaml\nurl: https://a.org/shop/\n```\n',
  })
  const out = path.join(root, 'out')
  await ingest.run({ ...config, root: out })
  const page = fs.readFileSync(path.join(out, 'pages/index.mdx'), 'utf8')
  expect(page).toContain('[Shop](http://localhost:1/shop/app/) and [others](https://a.org/other/)')
  expect(page).toContain('"open":"http://localhost:1/shop/app/"')
  expect(page).toContain('Read `https://a.org/shop/`')
  expect(page).toContain('```yaml\nurl: https://a.org/shop/\n```')
})
