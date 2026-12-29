/** The `network` block: what the index answers, shown as text and web links only. */
import { render, screen, waitFor } from '@testing-library/react'
import config from '../../site.config'
import Network from '../../components/Network'

jest.mock('../../site.config', () => ({ network: '' }))
const show = item => render(<Network items={[item]} />)
const answer = body => { global.fetch = jest.fn(async () => ({ ok: true, json: async () => ({ version: 1, ...body }) })) }
const site = { title: 'Friend', url: 'https://friend.test/' }

beforeEach(() => { config.network = 'https://index.test/' })


test('test_a_site_in_no_network_shows_nothing', () => {
  config.network = ''
  answer({})
  expect(show({ show: 'projects', title: 'Projects' }).container).toBeEmptyDOMElement()
  expect(global.fetch).not.toHaveBeenCalled()
})

test('test_projects_are_listed_by_kind_with_a_way_to_explore_them', async () => {
  answer({ explorer: 'https://flow.test/?network=x', sites: [
    { ...site, kind: 'project', pages: 1, updated: '2026-12-01T00:00:00Z' }, { title: 'A study', url: 'https://s.test/', kind: 'study' }, { title: 'Bad', url: 'javascript:alert(1)', kind: 'project' }] })
  show({ show: 'projects', kind: 'project' })
  expect(await screen.findByRole('link', { name: 'Friend' })).toHaveAttribute('href', site.url)
  expect(screen.getAllByRole('listitem')).toHaveLength(1)
  expect(screen.getByRole('link', { name: /diagram/ })).toHaveAttribute('href', 'https://flow.test/?network=x')
  expect(String(global.fetch.mock.calls[0][0])).toBe('https://index.test/api/network?limit=24')
})

test('test_a_chart_opens_in_this_sites_player_or_on_its_own_page', async () => {
  const charts = [{ title: 'Deck', url: 'https://friend.test/a.md?b=1', page: 'https://friend.test/how/', site }]
  answer({ charts })
  const { unmount } = show({ show: 'charts', play: '/play/' })
  expect(await screen.findByRole('link', { name: 'Deck' })).toHaveAttribute('href', `/play/?deck=${encodeURIComponent(charts[0].url)}`)
  unmount()
  show({ show: 'charts' })
  expect(await screen.findByRole('link', { name: 'Deck' })).toHaveAttribute('href', charts[0].page)
})

test('test_an_index_that_does_not_answer_says_so', async () => {
  global.fetch = jest.fn(async () => { throw new Error('down') })
  show({ show: 'activity' })
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('could not be reached'))
})
