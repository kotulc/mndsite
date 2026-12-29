/** The search box, its panel and the Pages listing together, over a router that keeps the address. */
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import NavbarSearch, { SiteSearchProvider } from '../../components/SiteSearch'
import Browse from '../../components/Browse'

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
    { name: 'Deployment notes', desc: 'A short overview.', url: '/guides/release', facets: { tags: ['stable', 'hosting'] } },
    { name: 'Themes', desc: 'Colours and type.', url: '/guides/themes', facets: { tags: ['stable'], status: 'preview' } },
    { name: 'About', desc: 'What it is.', url: '/about', facets: {} },
  ],
}))
jest.mock('../../site.config', () => ({
  title: 'Site', display: { crumbs: true },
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
    render(<SiteSearchProvider><NavbarSearch className="bar" />{pathname === '/browse' && <Browse />}</SiteSearchProvider>)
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

test('the listing is by folder, and labels in its address narrow it together', async () => {
  await open('/browse')
  expect(screen.getAllByRole('heading').map(h => h.textContent)).toEqual(['Site', 'Guides'])
  document.body.innerHTML = ''
  await open('/browse', { tag: ['stable', 'status:preview'] })
  expect(results()).toEqual(['Themes'])
  expect(held()).toEqual(['stable', 'preview'])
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
  const box = await open('/system/explore')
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
