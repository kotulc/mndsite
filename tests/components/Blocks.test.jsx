/** Blocks a reader presses, drags or writes in, and the network searched in the browser. */
import { fireEvent, render, screen } from '@testing-library/react'
import Compare from '../../components/Compare'
import Form from '../../components/Form'
import Video, { player_of } from '../../components/Video'
import { search_all } from '../../components/GlobalSearch'

// MndMap is ES modules alone, which Jest does not load
jest.mock('mndmap/wipe', () => ({ Wipe: ({ before, names }) => <span data-wipe>{[before, ...names].join(' ')}</span> }), { virtual: true })
jest.mock('../../site.config', () => ({ display: {}, frontmatter: { facets: {} }, theme: {} }))


test('test_a_video_asks_for_its_player_only_when_it_is_pressed', () => {
  const { container } = render(<Video items={[{ url: 'https://www.youtube.com/watch?v=-Q_3v&t=12', title: 'A race' }]} />)
  expect(container.querySelector('iframe')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Play A race, on YouTube' }))
  expect(container.querySelector('iframe').src).toBe('https://www.youtube-nocookie.com/embed/-Q_3v?autoplay=1&rel=0&start=12')
  expect(player_of('https://vimeo.com/263103464').src).toBe('https://player.vimeo.com/video/263103464?autoplay=1&dnt=1')
  expect(player_of('https://youtu.be/abc').src).toContain('/embed/abc?')
  expect(player_of('/assets/a.mp4')).toBeNull()
})

test('test_two_pictures_are_compared_the_older_over_the_newer', () => {
  const { container } = render(<Compare items={[{ before: '/a.png', after: '/b.png', names: ['2020', 'Now'], title: 'Home' }]} />)
  expect(screen.getByRole('img', { name: 'Home' })).toHaveAttribute('src', '/b.png')
  expect(container.querySelector('[data-wipe]').textContent).toBe('/a.png 2020 Now')
})

test('test_a_form_names_its_fields_and_where_it_goes', () => {
  const { container } = render(<Form items={[{ action: 'https://forms.test/x', fields: [{ name: 'Email', type: 'email', required: true }, { name: 'Message', type: 'long' }] }]} />)
  expect(container.querySelector('form')).toHaveAttribute('action', 'https://forms.test/x')
  expect(screen.getByLabelText(/Email/)).toBeRequired()
  expect(screen.getByLabelText('Message').tagName).toBe('TEXTAREA')
})

test('test_a_network_that_came_as_one_file_is_searched_here', () => {
  const site = { title: 'Shop', url: 'https://shop.test/' }
  const pages = [{ url: 'https://shop.test/a/', title: 'Prices', summary: 'What it costs', site, text: 'A wheel with thirty two spokes' }, { url: 'https://shop.test/b/', title: 'Spokes', summary: 'Kinds', site, text: '' }]
  expect(search_all(pages, 'spokes').map(r => r.title)).toEqual(['Spokes', 'Prices'])
  expect(search_all(pages, 'thirty')[0].summary).toContain('thirty two')
  expect(search_all(pages, 'nothing')).toEqual([])
  expect(search_all(pages, '')).toHaveLength(2)
})
