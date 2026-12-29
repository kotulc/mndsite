/** The Feed and its blocks in the sidebar, which share one address. */
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import FeedBlocks from '../../components/feed/FeedBlocks'
import PublishedFeed from '../../components/feed/PublishedFeed'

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
  { id: 'n2', title: 'A post elsewhere', date: '2026-01-15', href: 'https://b.test/p/', site: 'Shop', sources: [], facets: [] },
]) }))
jest.mock('../../public/post-feed.json', () => [
  { id: 'a', title: 'Newest', date: '2026-02-01', href: '/a', sources: [], facets: [{ name: 'tags', label: 'Tags', values: ['news'] }] },
  { id: 'b', title: 'Older', date: '2026-01-01', href: '/b', sources: [{ url: 'https://c.test/talk.mp4' }], facets: [] },
])
jest.mock('../../site.config', () => ({ title: 'Site', display: {}, network: '/', feed: { path: '/updates', network: true }, rss: { site_url: 'https://a.test/' }, frontmatter: { facets: { tags: { key: ['tags'], label: 'Tags' } } } }))

const titles = () => [...document.querySelectorAll('.mnd-feed-title')].map(title => title.textContent)
const block = name => within(screen.getByText(name, { selector: '.mnd-block-name' }).closest('details'))
const press = async button => act(async () => { fireEvent.click(button) })

beforeEach(async () => {
  mockRoute = { pathname: '/updates', query: {}, asPath: '/updates' }
  await act(async () => { render(<><FeedBlocks /><PublishedFeed /></>) })
})

test('subscribing is a link in the sidebar, and updates are one switch, not a mark on each', async () => {
  expect(block('Subscribe').getByRole('link').getAttribute('href')).toBe('https://a.test/rss.xml')
  expect(titles()).toEqual(['3 pages updated on Shop', 'Newest', 'A post elsewhere', 'Older'])
  expect([...document.querySelectorAll('.mnd-feed-type')].map(badge => badge.textContent)).toEqual(['Article', 'Article', 'Video'])
  const updates = block('Show').getByRole('switch')
  expect(updates.getAttribute('aria-checked')).toBe('true')
  await press(updates)
  expect(mockRoute.query).toEqual({ updates: 'off' })
  // Posts of other sites stay
  expect(titles()).toEqual(['Newest', 'A post elsewhere', 'Older'])
  await press(updates)
  expect(mockRoute.query).toEqual({})
})

test('a kind and a tag narrow the list, and are let go over it', async () => {
  await press(block('Show').getByRole('button', { name: /Video/ }))
  expect(titles()).toEqual(['Older'])
  await press(screen.getByRole('button', { name: 'Stop filtering by Video' }))
  await press(block('Tags').getByRole('button', { name: /news/ }))
  expect(titles()).toEqual(['Newest'])
  expect(screen.getByRole('status').textContent).toBe('1 entry')
  await press(screen.getByRole('button', { name: 'Stop filtering by news' }))
  await press(screen.getByRole('button', { name: /Newest first/ }))
  expect(titles()).toEqual(['Older', 'A post elsewhere', 'Newest', '3 pages updated on Shop'])
})
