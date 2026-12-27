jest.mock('mndmap', () => ({ read: text => JSON.parse(text), readPage() {}, gather() {}, Problems() {}, Stack() {} }), { virtual: true })
jest.mock('mndmap/style.css', () => ({}), { virtual: true })
jest.mock('../../public/site-meta.json', () => ({ pages: [{ url: '/a', name: 'A', desc: 'First' }, { url: '/f', name: 'F' }, { url: '/f/one', name: 'One', desc: 'Says one' }, { url: '/f/one/deep', name: 'Deep' }] }), { virtual: true })
import { page_items } from '../../components/Stage'
import { pages_deck } from '../../components/Stack'


test('test_a_folder_is_its_own_pages', () => {
  expect(page_items('/f')).toEqual([{ title: 'One', url: '/f/one/', text: 'Says one', image: undefined }])
})

test('test_a_folder_deck_shows_its_pages_then_their_sections', () => {
  const cards = { '/f/one': { kids: ['/f/one#x', '/f/one/deep'] }, '/f/one#x': { title: 'X', summary: '<p>a &lt; <b>b</b></p>' }, '/f/one/deep': { title: 'Deep' } }
  const { slides } = pages_deck(page_items('/f'), 'F', 'Line', cards)
  expect(slides.map(s => s.title)).toEqual(['F', 'One'])
  expect(slides[1].nodes).toEqual([{ id: 'p0s0', label: 'X', body: 'a < b' }])
})

test('test_many_pages_take_several_slides', () => {
  const pages = Array.from({ length: 10 }, (_, i) => ({ title: `P${i}`, url: `/p${i}/` }))
  expect(pages_deck(pages, 'T').slides.map(s => s.nodes.length)).toEqual([9, 1])
})
