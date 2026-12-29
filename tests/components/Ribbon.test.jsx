import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { useRouter } from 'next/router'
import Ribbon, { ribbon_links } from '../../components/Ribbon'

const wide = matches => { window.matchMedia = () => ({ matches, addEventListener() {}, removeEventListener() {} }) }
beforeEach(() => wide(true))

jest.mock('../../site.config', () => ({ display: { ribbon: [] } }), { virtual: true })
jest.mock('next/router', () => ({ useRouter: jest.fn() }))


test('test_ribbon_pages_are_the_top_level_in_order', () => {
  const meta = { index: 'Home', projects: 'Projects', guide: { title: 'Guide' }, browse: { display: 'hidden' }, gone: 'Gone' }
  const pages = [{ url: '/' }, { url: '/guide', name: 'All' }, { url: '/projects/one', name: 'One' }, { url: '/browse' }]
  expect(ribbon_links('pages', meta, pages)).toEqual([
    { name: 'Projects', href: '/projects/one/', under: '/projects/' }, { name: 'Guide', href: '/guide/', under: '/guide/' },
  ])
})

test('test_ribbon_without_links_is_for_an_app_alone', () => {
  useRouter.mockReturnValue({ asPath: '/' })
  expect(ribbon_links('app', { one: 'One' }, [{ url: '/one' }])).toEqual([])
  expect(render(<Ribbon links={[]} />).container.querySelector('nav')).toBeNull()
  expect(render(<Ribbon links={[]} app />).container.querySelector('nav')).not.toBeNull()
})

test('test_ribbon_keeps_listed_links', () => {
  const links = [{ name: 'Blog', href: '/blog/' }]
  expect(ribbon_links(links, {}, [])).toBe(links)
})

test('test_ribbon_marks_the_section_a_page_is_in', () => {
  const links = [{ name: 'Home', href: '/' }, { name: 'Projects', href: '/projects/' }, { name: 'Blog', href: '/blog/' }]
  const current = asPath => {
    useRouter.mockReturnValue({ asPath })
    const { container } = render(<Ribbon links={links} />)
    return [...container.querySelectorAll('[aria-current]')].map(a => a.textContent)
  }
  expect(current('/')).toEqual(['Home'])
  expect(current('/projects/one/')).toEqual(['Projects'])
  expect(current('/blog/first/?q=a')).toEqual(['Blog'])
  expect(current('/elsewhere/')).toEqual([])
})

test('test_ribbon_draws_the_bar_of_the_app_alone', () => {
  useRouter.mockReturnValue({ asPath: '/app/' })
  const { container } = render(<><Ribbon links={[{ name: 'Home', href: '/' }]} /><div className="site-app"><iframe title="app" /></div></>)
  const app = container.querySelector('iframe').contentWindow
  const said = jest.spyOn(app, 'postMessage').mockImplementation(() => {})
  const say = source => act(() => { window.dispatchEvent(new MessageEvent('message', { origin: window.location.origin, source,
    data: { type: 'mnd:bar', title: 'Deck', tools: [{ id: 'edit', label: 'Edit', icon: 'M0 0' }] } })) })
  say(window)
  expect(screen.queryByText('Deck')).toBeNull()
  say(app)
  expect(screen.getByText('Deck')).toBeTruthy()
  fireEvent.click(screen.getByLabelText('Edit'))
  expect(said).toHaveBeenCalledWith({ type: 'mnd:press', id: 'edit' }, window.location.origin)
})
