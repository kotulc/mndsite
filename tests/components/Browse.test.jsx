/** The search box, its panel and the Pages listing together, over a router that keeps the address. */
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import NavbarSearch, { SiteSearchProvider } from '../../components/SiteSearch'
import Browse from '../../components/Browse'
import { elsewhere } from '../../components/GlobalSearch'
import BrowseBlocks from '../../components/BrowseBlocks'

let mockRoute
const mockListeners = new Set()
jest.mock('next/router', () => {
  const { useReducer, useEffect } = require('react')
  const go = kind => async ({ pathname, query }) => {
    const params = new URLSearchParams(Object.entries(query).flatMap(([k, v]) => [v].flat().map(x => [k, x])))
    mockRoute = { pathname, query, asPath: `${pathname}?${params}`, kinds: [...mockRoute.kinds, kind] }
    mockListeners.forEach(tell => tell())
    return true
  }
  return { useRouter: () => {
    const [, tell] = useReducer(n => n + 1, 0)
    useEffect(() => { mockListeners.add(tell); return () => mockListeners.delete(tell) }, [])
    return { ...mockRoute, basePath: '', isReady: true, push: go('push'), replace: go('replace') }
  } }
})
jest.mock('next/dynamic', () => () => () => null)
jest.mock('../../public/site-meta.json', () => ({
  browse: '/browse',
  pages: [
    { name: 'Deployment notes', desc: 'A short overview.', url: '/guides/release', shows: ['code', 'image'], facets: { tags: ['stable', 'hosting'] } },
    { name: 'Themes', desc: 'Colours and type.', url: '/guides/themes', shows: ['image'], facets: { tags: ['stable'], status: 'preview' } },
    { name: 'About', desc: 'What it is.', url: '/about', facets: {} },
  ],
}))
jest.mock('../../site.config', () => ({
  title: 'Site', search: { global: 'https://index.test/api/search' }, rss: { site_url: 'https://site.test/' }, display: { crumbs: true },
  frontmatter: { facets: { tags: { key: ['tags'], label: 'Tags' }, status: { key: ['status'], label: 'Status' } } },
}))

const originalFetch = global.fetch
beforeEach(() => {
  Element.prototype.scrollIntoView = () => {}
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      '/guides/release': 'Unrelated introduction. '.repeat(12) +
        'Build the C++ tools before publishing the release. ' + 'Further reading. '.repeat(12),
      '/guides/themes': 'Pick a palette.', '/about': 'Made with tools.',
    }),
  })
})
afterEach(() => { global.fetch = originalFetch })

async function open(pathname, query = {}) {
  mockRoute = { pathname, query, asPath: pathname + JSON.stringify(query), kinds: [] }
  await act(async () => {
    render(<SiteSearchProvider><NavbarSearch className="bar" />{pathname === '/browse' && <><Browse /><BrowseBlocks /></>}</SiteSearchProvider>)
  })
  return screen.getByRole('combobox')
}
const type = (box, value) => act(async () => { box.focus(); fireEvent.change(box, { target: { value } }) })
const press = (box, key) => act(async () => { fireEvent.keyDown(box, { key }) })
const enter = box => act(async () => { fireEvent.submit(box.form) })
const results = () => [...document.querySelectorAll('.browse-result .mnd-feed-title')].map(a => a.textContent)
const held = () => screen.queryAllByRole('button', { name: /^Remove / }).map(b => b.textContent.replace('×', ''))


test('shows a short body excerpt and marks a literal, case-insensitive match', async () => {
  await open('/browse', { q: 'c++ tools' })
  const result = document.querySelector('.browse-result')
  expect(result.querySelector('.mnd-feed-search-excerpt')).toHaveTextContent('Build the C++ tools before publishing')
  expect(result.querySelector('.mnd-feed-search-excerpt').textContent.length).toBeLessThan(200)
  expect([...result.querySelectorAll('mark')].map(mark => mark.textContent)).toEqual(['C++', 'tools'])
})

test.each([
  ['deployment', 'a[href*="/guides/release"] mark', 'Deployment'],
  ['guides/release', '.mnd-feed-meta mark', 'guides/release'],
  ['stable', '.mnd-feed-tags mark', 'stable'],
])('marks the visible source of a %s match', async (term, selector, expected) => {
  await open('/browse', { q: term })
  expect(document.querySelector('.browse-result').querySelector(selector)).toHaveTextContent(expected)
})

test('words apart find a page, after those with them together', async () => {
  await open('/browse', { q: 'tools release' })
  expect(results()).toEqual(['Deployment notes'])
})

test('the listing is one list that says where each page is, and labels in its address narrow it together', async () => {
  await open('/browse')
  expect([...document.querySelectorAll('.browse-result .mnd-feed-meta')].map(m => m.textContent)).toEqual(['Guides', 'Guides', 'Site'])
  document.body.innerHTML = ''
  await open('/browse', { tag: ['stable', 'status:preview'] })
  expect(results()).toEqual(['Themes'])
  expect(held()).toEqual(['stable', 'preview'])
})

test('with nothing asked, the box leads to every page', async () => {
  const box = await open('/about')
  await act(async () => { box.focus() })
  await act(async () => { fireEvent.click(screen.getByText('Browse all pages')) })
  expect(mockRoute).toMatchObject({ pathname: '/browse', query: {} })
  await act(async () => { box.focus() })
  expect(screen.queryByText(/^Browse all/)).toBeNull()
})

test('a search of all sites is site by site, this one first, and can keep to one of them and to a tag', async () => {
  const local = global.fetch
  const site = { title: 'Shop', url: 'https://shop.test/' }
  global.fetch = jest.fn(async (url, ...rest) => String(url).startsWith('https://index.test') ? { ok: true, json: async () => ({ version: 1, results: String(url).includes('q=overview') ? [
    { url: 'https://shop.test/a', title: 'Overview', site, summary: 'What we sell.', tags: ['stable'], date: '2026-01-02' }, { url: 'https://shop.test/b', title: 'Another overview', site }] : [] }) } : local(url, ...rest))
  await open('/browse', { q: 'overview' })
  await waitFor(() => expect(results()).toEqual(['Deployment notes', 'Overview', 'Another overview']))
  expect([...document.querySelectorAll('.browse-result .mnd-feed-site')].map(m => m.textContent)).toEqual(['Guides', 'Shop', 'Shop'])
  expect(screen.getAllByRole('heading').map(h => h.textContent)).toEqual(['SSite1', 'SShop2'])
  document.body.innerHTML = ''
  await open('/browse', { q: 'overview', site: 'Shop', tag: 'stable' })
  expect(results()).toEqual(['Overview'])
})

test('an older address still names a label by its facet', async () => {
  await open('/browse', { facet: 'status', tag: 'preview' })
  expect(results()).toEqual(['Themes'])
})

test('a label pressed on the listing joins the search, and Backspace takes it back', async () => {
  const box = await open('/browse', { q: 'e' })
  await act(async () => { fireEvent.click(within(screen.getByRole('group', { name: 'Filter by tag' })).getByText('hosting')) })
  expect(mockRoute.query).toEqual({ q: 'e', tag: ['hosting'] })
  expect(results()).toEqual(['Deployment notes'])
  await type(box, '')
  await press(box, 'Backspace')
  expect(held()).toEqual([])
  expect(mockRoute.query.tag).toBeUndefined()
})

test('off the listing, typing answers in place and Enter opens the listing', async () => {
  const box = await open('/about')
  await type(box, 'dep')
  const panel = screen.getByRole('listbox')
  await waitFor(() => expect(within(panel).getByText('See it in Pages')).toBeInTheDocument())
  expect(mockRoute.pathname).toBe('/about')
  await enter(box)
  expect(mockRoute).toMatchObject({ pathname: '/browse', query: { q: 'dep' }, kinds: ['push'] })
})

test('the arrows take an offered tag, which leaves the words not used for it', async () => {
  const box = await open('/about')
  await type(box, 'overview sta')
  await press(box, 'ArrowDown')
  expect(document.getElementById(box.getAttribute('aria-activedescendant'))).toHaveTextContent(/^stable$/)
  await enter(box)
  expect(held()).toEqual(['stable'])
  expect(box.value).toBe('overview')
  expect(mockRoute.pathname).toBe('/about')
})

test('# names a tag: Enter takes the first, and one that names nothing searches nothing', async () => {
  const box = await open('/about')
  await type(box, '#ho')
  await enter(box)
  expect(held()).toEqual(['hosting'])
  await type(box, '#nothing')
  expect(screen.getByText(/^No tag by that name/)).toBeInTheDocument()
  await enter(box)
  expect(mockRoute.pathname).toBe('/about')
})

test('Escape closes the panel and keeps what is typed', async () => {
  const box = await open('/about')
  await type(box, 'dep')
  await press(box, 'Escape')
  expect(screen.queryByRole('listbox')).toBeNull()
  expect(box.value).toBe('dep')
})

test('on an app\'s page what the app holds is offered first, and Enter chooses it', async () => {
  const site = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'site-app' }))
  const app = site.appendChild(document.createElement('iframe')).contentWindow
  const sent = jest.spyOn(app, 'postMessage').mockImplementation(() => {})
  const say = (data, source = app) => act(async () => { window.dispatchEvent(new MessageEvent('message', { origin: window.location.origin, source, data })) })
  const box = await open('/cards')
  await say({ type: 'mnd:finds' })
  await type(box, 'theme')
  expect(sent).toHaveBeenCalledWith({ type: 'mnd:find', words: 'theme' }, window.location.origin)
  const items = [{ id: 'look', label: 'Theme maker', detail: 'service', icon: 'tag' }, { id: 7, label: 'odd' }]
  await say({ type: 'mnd:found', words: 'theme', items }, window)
  expect(screen.queryByText('In this view')).toBeNull()
  await say({ type: 'mnd:found', words: 'theme', items })
  expect(screen.getAllByRole('option').map(o => o.textContent)).toEqual(['Theme makerservice', expect.stringContaining('Themes'), expect.stringContaining('See it in Pages')])
  await enter(box)
  expect(sent).toHaveBeenCalledWith({ type: 'mnd:pick', id: 'look' }, window.location.origin)
  expect(box).toHaveValue('')
  site.remove()
})


test('the sidebar keeps the listing to one section, and lets go of it', async () => {
  await open('/browse', { site: 'Site' })
  const show = within(screen.getByText('Sections').closest('details'))
  await act(async () => { fireEvent.click(show.getByRole('button', { name: /Guides/ })) })
  expect(mockRoute.query.section).toBe('Guides')
  expect(results()).toEqual(['Deployment notes', 'Themes'])
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Stop filtering by Guides' })) })
  expect(results()).toHaveLength(3)
})

test('the sidebar shows the most used tags, and the rest when asked', async () => {
  const LabelRow = require('../../components/LabelRow').default
  const tag = i => ({ key: `t${i}`, facet: 'tags', term: `t${i}` })
  const rows = Array.from({ length: 20 }, (_, i) => ({ labels: [tag(i)], keys: new Set([`t${i}`]) }))
  const chips = () => document.querySelectorAll('.label-row .chip').length
  const { rerender } = render(<LabelRow rows={rows} shown={rows} labels={[]} toggle={() => {}} />)
  expect(chips()).toBe(12)
  fireEvent.click(screen.getByRole('button', { name: '8 more' }))
  expect(chips()).toBe(20)
  fireEvent.click(screen.getByRole('button', { name: 'Fewer' }))
  // One held is always there, and a few more are shown outright
  rerender(<LabelRow rows={rows} shown={rows} labels={[tag(9)]} toggle={() => {}} />)
  expect(screen.getByRole('button', { name: /^t9/ })).toBeInTheDocument()
  rerender(<LabelRow rows={rows.slice(0, 15)} shown={rows.slice(0, 15)} labels={[]} toggle={() => {}} />)
  expect(chips()).toBe(15)
})

// Last: what is listed is kept for the visit
test('before anything is typed every site\'s pages are listed, and a tag or a site narrows them', async () => {
  const local = global.fetch
  const site = { title: 'Shop', url: 'https://shop.test/' }
  const own = { url: 'https://site.test/about', title: 'About', site: { title: 'Site', url: 'https://site.test/' } }
  const listed = [own, { url: 'https://shop.test/a', title: 'Prices', site, tags: ['stable', 'preview'], shows: ['image', 'odd'] }, { url: 'https://shop.test/b', title: 'Opening hours', site, date: '2026-01-02' }]
  global.fetch = jest.fn(async (url, ...rest) => String(url) === 'https://index.test/api/pages' ? { ok: true, json: async () => ({ version: 1, results: listed }) } : local(url, ...rest))
  await open('/browse')
  await waitFor(() => expect(results()).toEqual(['Deployment notes', 'Themes', 'About', 'Prices', 'Opening hours']))
  expect(screen.getByRole('status')).toHaveTextContent('5 pages · 2 sites')
  // The folders of several sites say nothing together; what their pages hold does
  expect(screen.queryByText('Sections')).toBeNull()
  const filters = within(screen.getByText('Filters').closest('details'))
  expect(filters.getAllByRole('button').map(b => b.textContent)).toEqual(['Everything5', 'Posts1', 'Pictures3', 'Code examples1'])
  await act(async () => { fireEvent.click(filters.getByRole('button', { name: /Pictures/ })) })
  expect(mockRoute.query.media).toBe('image')
  expect(results()).toEqual(['Deployment notes', 'Themes', 'Prices'])
  document.body.innerHTML = ''
  await open('/browse', { tag: 'stable' })
  await waitFor(() => expect(results()).toEqual(['Deployment notes', 'Themes', 'Prices']))
  document.body.innerHTML = ''
  // A word this site has under another facet is one label on every site
  await open('/browse', { tag: 'status:preview' })
  await waitFor(() => expect(results()).toEqual(['Themes', 'Prices']))
  document.body.innerHTML = ''
  const box = await open('/browse', { site: 'Shop' })
  await waitFor(() => expect(results()).toEqual(['Prices', 'Opening hours']))
  // What was listed is no answer to words
  await type(box, 'themes')
  await waitFor(() => expect(results()).toEqual(['Themes']))
})

test('a site in a folder of this one\'s address is another site', () => {
  const from = (url, site) => elsewhere({ url, site: { url: site } })
  expect(from('https://site.test/guides/', 'https://site.test/')).toBe(false)
  expect(from('https://site.test/shop/prices/', 'https://site.test/shop/')).toBe(true)
  expect(from('https://other.test/a/', 'https://other.test/')).toBe(true)
})
