/** The Feed and its blocks in the sidebar, which share one address. */
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import FeedBlocks from '../../components/feed/FeedBlocks'
import PublishedFeed from '../../components/feed/PublishedFeed'
import { tree_of } from '../../components/feed/feedTree'

let mockRoute
const mockListeners = new Set()
jest.mock('next/router', () => {
  const { useReducer, useEffect } = require('react')
  const push = ({ pathname, query }) => { mockRoute = { pathname, query, asPath: JSON.stringify(query) }; mockListeners.forEach(tell => tell()) }
  return { useRouter: () => {
    const [, tell] = useReducer(n => n + 1, 0)
    useEffect(() => { mockListeners.add(tell); return () => mockListeners.delete(tell) }, [])
    return { ...mockRoute, isReady: true, push }
  } }
})
jest.mock('../../components/feed/FeedMarkdown', () => ({ __esModule: true, default: ({ children }) => <p>{children}</p> }))
jest.mock('../../components/activity.mjs', () => ({ network_news: jest.fn(async () => [
  { id: 'n1', title: '3 pages updated on Shop', date: '2026-02-03', href: 'https://b.test/', site: 'Shop', sources: [], facets: [], update: true },
  { id: 'n2', title: 'A post elsewhere', date: '2026-01-15', href: 'https://b.test/p/', base: 'https://b.test/', site: 'Shop', sources: [], facets: [], tags: ['trade'] },
]), network_commits: jest.fn(async () => [{ title: 'Shop', url: 'https://b.test/', repo: 'https://g.test/shop', commits: [{ title: 'Fix the till', url: 'https://g.test/shop/commit/1', at: '2026-02-03T00:00:00Z' }] }]) }))
jest.mock('../../public/post-feed.json', () => [
  { id: 'a', title: 'Newest', date: '2026-02-01', href: '/a', sources: [], facets: [{ name: 'tags', label: 'Tags', values: ['news'] }] },
  { id: 'b', title: 'Older', date: '2026-01-01', href: '/b', cover: { url: '/_assets/b.jpg' }, sources: [{ url: 'https://c.test/talk.mp4' }], facets: [] },
])
jest.mock('../../site.config', () => ({ title: 'Site', display: {}, network: '/', posts: { path: '/updates', network: true }, rss: { site_url: 'https://a.test/' }, frontmatter: { facets: { tags: { key: ['tags'], label: 'Tags' } } } }))

const titles = () => [...document.querySelectorAll('.mnd-feed-title')].map(title => title.textContent)
const block = name => within(screen.getByText(name, { selector: '.mnd-block-name' }).closest('details'))
const press = async button => act(async () => { fireEvent.click(button) })

beforeEach(async () => {
  global.fetch = jest.fn(async () => ({ ok: true, json: async () => ({ items: [{ url: 'https://b.test/p/', content_text: 'Said there.' }] }) }))
  global.ResizeObserver = class { observe() {} disconnect() {} }
  mockRoute = { pathname: '/updates', query: {}, asPath: '/updates' }
  await act(async () => { render(<><FeedBlocks /><PublishedFeed /></>) })
})

test('the feed holds every site\'s posts and no other news, and the tabs the site\'s own and the work on them', async () => {
  expect(block('Subscribe').getByRole('link').getAttribute('href')).toBe('https://a.test/rss.xml')
  expect(titles()).toEqual(['Newest', 'A post elsewhere', 'Older'])
  expect(block('Filters').getAllByRole('button').map(b => b.textContent)).toEqual(['Everything3', 'Articles2', 'Video1'])
  await press(screen.getByRole('button', { name: 'Posts' }))
  expect(mockRoute.query).toEqual({ view: 'posts' })
  expect(titles()).toEqual(['Newest', 'Older'])
  await press(screen.getByRole('button', { name: 'Git activity' }))
  expect(titles()).toEqual(['SShop'])   // Its initial, then its name; one alone is open
  expect(screen.getByRole('link', { name: 'Fix the till' }).getAttribute('href')).toBe('https://g.test/shop/commit/1')
  await press(screen.getByRole('button', { name: 'Feed' }))
  expect(mockRoute.query).toEqual({})
})

test('a post opened says how it begins, another site\'s as its own feed has it', async () => {
  await press(screen.getByText('A post elsewhere'))
  expect(global.fetch.mock.calls.map(([url]) => String(url))).toEqual(['https://b.test/feed.json'])
  expect(await screen.findByText('Said there.')).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Open full post' }).getAttribute('href')).toBe('https://b.test/p/')
})

test('a blog may lead with its newest picture, until something narrows the list', async () => {
  require('../../site.config').posts.lead = true
  await press(block('Filters').getByRole('button', { name: /Video/ }))
  expect(document.querySelector('.feed-lead')).toBeNull()
  await press(block('Filters').getByRole('button', { name: /Everything/ }))
  expect(within(document.querySelector('.feed-lead')).getByRole('link', { name: 'Older' }).getAttribute('href')).toBe('/b')
  expect(titles()).not.toContain('Older')
  delete require('../../site.config').posts.lead
})

test('a kind and a tag narrow the list, and are let go over it', async () => {
  await press(block('Filters').getByRole('button', { name: /Video/ }))
  expect(titles()).toEqual(['Older'])
  await press(screen.getByRole('button', { name: 'Stop filtering by Video' }))
  await press(block('Tags').getByRole('button', { name: /news/ }))
  expect(titles()).toEqual(['Newest'])
  expect(screen.getByRole('status').textContent).toBe('1 post')
  await press(screen.getByRole('button', { name: 'Stop filtering by news' }))
  await press(screen.getByRole('button', { name: /Newest first/ }))
  expect(titles()).toEqual(['Older', 'A post elsewhere', 'Newest'])
})

test('posts of other sites are found by their tags', async () => {
  await press(block('Tags').getByRole('button', { name: /trade/ }))
  expect(titles()).toEqual(['A post elsewhere'])
})

test('the tree beside the feed lists the sites in it, and one picked shows its own news alone', async () => {
  const [meta, ...pages] = tree_of([{ kind: 'Meta', data: { index: 'All' } }, { kind: 'MdxPage', name: 'index' }, { kind: 'MdxPage', name: 'a-post' }], { label: 'Feed Pages', sites: [['Bank', 1], ['Shop', 2]], site: 'Shop', name: 'All', link: site => `/updates/${site && `?site=${site}`}` })
  expect(Object.values(meta.data).map(row => row.href ?? row.title ?? row.display)).toEqual(['Feed Pages', '/updates/', '/updates/?site=Bank', '/updates/?site=Shop', 'hidden', 'hidden'])
  expect(pages).toHaveLength(2)
  await act(async () => { mockRoute = { ...mockRoute, query: { site: 'Shop' }, asPath: '/updates/?site=Shop' }; mockListeners.forEach(tell => tell()) })
  expect(titles()).toEqual(['A post elsewhere'])
})
