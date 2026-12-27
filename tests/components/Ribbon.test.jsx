import { act, fireEvent, render, screen } from '@testing-library/react'
import { useRouter } from 'next/router'
import Ribbon, { ribbon_links } from '../../components/Ribbon'

const wide = matches => { window.matchMedia = () => ({ matches, addEventListener() {}, removeEventListener() {} }) }
beforeEach(() => wide(true))

jest.mock('next/router', () => ({ useRouter: jest.fn() }))


test('test_ribbon_pages_are_the_top_level_in_order', () => {
  const meta = { index: 'Home', projects: 'Projects', guide: { title: 'Guide' }, browse: { display: 'hidden' }, gone: 'Gone' }
  const pages = [{ url: '/' }, { url: '/guide', name: 'All' }, { url: '/projects/one', name: 'One' }, { url: '/browse' }]
  expect(ribbon_links('pages', meta, pages)).toEqual([
    { name: 'Projects', href: '/projects/one/' }, { name: 'Guide', href: '/guide/' },
  ])
})

test('test_ribbon_keeps_listed_links', () => {
  const links = [{ name: 'Blog', href: '/blog/' }]
  expect(ribbon_links(links, {}, [])).toBe(links)
})

test('test_ribbon_marks_one_link_and_opens_sister_sites_here', () => {
  const links = [{ name: 'Space', href: 'https://example.com/' }, { name: 'This', href: '/' }, { name: 'Blog', href: '/blog/' }]
  const current = asPath => {
    useRouter.mockReturnValue({ asPath })
    const { container } = render(<Ribbon links={links} />)
    expect(container.querySelector('[target]')).toBeNull()
    return [...container.querySelectorAll('[aria-current]')].map(a => a.textContent)
  }
  expect(current('/blog/first/')).toEqual(['Blog'])
  expect(current('/guide/')).toEqual(['This'])
})

test('test_ribbon_is_steered_by_the_page', () => {
  useRouter.mockReturnValue({ asPath: '/' })
  const { container } = render(<Ribbon links={[{ name: 'Home', href: '/' }, { name: 'One', href: '/one/' }]} />)
  act(() => { window.dispatchEvent(new CustomEvent('site:ribbon', { detail: { at: '/one/' } })) })
  expect(container.querySelector('[aria-current]').textContent).toBe('One')

  const picked = []
  const hold = e => { picked.push(e.detail.href); e.preventDefault() }
  window.addEventListener('site:ribbon-pick', hold)
  expect(fireEvent.click(screen.getByText('One'))).toBe(false)
  window.removeEventListener('site:ribbon-pick', hold)
  expect(picked).toEqual(['/one/'])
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
