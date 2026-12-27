import { render } from '@testing-library/react'
import { useRouter } from 'next/router'
import Ribbon, { ribbon_links } from '../../components/Ribbon'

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
