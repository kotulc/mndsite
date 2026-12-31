/** The system's cards on a page: a drawing leads to the same place in what explores them, and a card to where it is told of. */
import { render, screen } from '@testing-library/react'

jest.mock('../../public/system.json', () => ({ title: 'Shop', explorer: 'https://flow.test/app/', lines: [], legend: [], tags: [],
  cards: [{ id: 'till', page: 'tools/till/' }, { id: 'bank', url: 'https://bank.test/' }, { id: 'shelf' }].map(c => ({ name: c.id, tags: [], ...c })) }), { virtual: true })
jest.mock('../../components/cardface.mjs', () => ({ drawn: () => '', find_card: (system, id) => system.cards.find(c => c.id === id), front: () => undefined, ID_HUES: [], key: x => x, short: x => x, STATUS_ICON: {} }))
import Cards from '../../components/Cards'

const leads = name => screen.getByRole('link', { name }).getAttribute('href')


test('test_a_drawing_opens_at_its_place_in_the_explorer', () => {
  render(<Cards items={[{ show: 'flow', title: 'How it flows', drawn: '<svg></svg>', at: '?view=flow#shop/' }]} />)
  expect(leads('Explore: How it flows')).toBe('https://flow.test/app/?view=flow#shop/')
})

test('test_a_card_leads_to_its_page_else_its_website_else_its_place_in_the_diagram', () => {
  render(<Cards items={[{ show: 'list', cards: ['till', 'bank', 'shelf'] }]} />)
  expect(['till', 'bank', 'shelf'].map(leads)).toEqual(['/tools/till/', 'https://bank.test/', 'https://flow.test/app/#shelf'])
})
