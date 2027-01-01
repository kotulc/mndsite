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
jest.mock('../../components/activity.mjs', () => ({ network_news: jest.fn(async () => [
  { id: 'n1', title: '3 pages updated on Shop', date: '2026-02-03', href: 'https://b.test/', site: 'Shop', sources: [], facets: [], update: true },
  { id: 'n2', title: 'A post elsewhere', date: '2026-01-15', href: 'https://b.test/p/', site: 'Shop', sources: [], facets: [], tags: ['trade'] },
]) }))
jest.mock('../../public/post-feed.json', () => [
  { id: 'a', title: 'Newest', date: '2026-02-01', href: '/a', sources: [], facets: [{ name: 'tags', label: 'Tags', values: ['news'] }] },
  { id: 'b', title: 'Older', date: '2026-01-01', href: '/b', cover: { url: '/_assets/b.jpg' }, sources: [{ url: 'https://c.test/talk.mp4' }], facets: [] },
])
jest.mock('../../site.config', () => ({ title: 'Site', display: {}, network: '/', feed: { path: '/updates', network: true }, rss: { site_url: 'https://a.test/' }, frontmatter: { facets: { tags: { key: ['tags'], label: 'Tags' } } } }))

const titles = () => [...document.querySelectorAll('.mnd-feed-title')].map(title => title.textContent)
const block = name => within(screen.getByText(name, { selector: '.mnd-block-name' }).closest('details'))
const press = async button => act(async () => { fireEvent.click(button) })

beforeEach(async () => {
  global.fetch = jest.fn(async () => ({ ok: false }))   // No repositories to tell of
  mockRoute = { pathname: '/updates', query: {}, asPath: '/updates' }
  await act(async () => { render(<><FeedBlocks /><PublishedFeed /></>) })
})

test('subscribing is a link in the sidebar, and updates are a filter, not a mark on each', async () => {
  expect(block('Subscribe').getByRole('link').getAttribute('href')).toBe('https://a.test/rss.xml')
  expect(titles()).toEqual(['3 pages updated on Shop', 'Newest', 'A post elsewhere', 'Older'])
  expect([...document.querySelectorAll('.mnd-feed-type')].map(badge => badge.textContent)).toEqual(['Article', 'Article', 'Video'])
  expect(block('Filters').getAllByRole('button').map(b => b.textContent)).toEqual(['Everything4', 'Posts3', 'Articles2', 'Video1', 'Site updates1'])
  await press(block('Filters').getByRole('button', { name: /Site updates/ }))
  expect(titles()).toEqual(['3 pages updated on Shop'])
  await press(block('Filters').getByRole('button', { name: /Posts/ }))
  expect(mockRoute.query).toEqual({ media: 'post' })
  // Posts of other sites stay
  expect(titles()).toEqual(['Newest', 'A post elsewhere', 'Older'])
  await press(block('Filters').getByRole('button', { name: /Everything/ }))
  expect(mockRoute.query).toEqual({})
  await act(async () => { mockRoute = { ...mockRoute, query: { updates: 'off' }, asPath: 'off' }; mockListeners.forEach(tell => tell()) })
  expect(titles()).toEqual(['Newest', 'A post elsewhere', 'Older'])
})

test('a blog may lead with its newest picture, until something narrows the list', async () => {
  require('../../site.config').feed.lead = true
  await press(block('Filters').getByRole('button', { name: /Posts/ }))
  expect(document.querySelector('.feed-lead')).toBeNull()
  await press(block('Filters').getByRole('button', { name: /Everything/ }))
  expect(within(document.querySelector('.feed-lead')).getByRole('link', { name: 'Older' }).getAttribute('href')).toBe('/b')
  expect(titles()).not.toContain('Older')
  delete require('../../site.config').feed.lead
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
  expect(titles()).toEqual(['Older', 'A post elsewhere', 'Newest', '3 pages updated on Shop'])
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
  expect(titles()).toEqual(['3 pages updated on Shop', 'A post elsewhere'])
})
