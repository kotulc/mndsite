import { render } from '@testing-library/react'
import { useRouter } from 'next/router'
import Ribbon, { ribbon_links } from '../../components/Ribbon'
import HubLink from '../../components/HubLink'

const wide = matches => { window.matchMedia = () => ({ matches, addEventListener() {}, removeEventListener() {} }) }
beforeEach(() => wide(true))

jest.mock('../../site.config', () => ({ title: 'My site', hub: { title: 'Hub', url: '/' }, display: { ribbon: [], navbar: ['theme'] } }), { virtual: true })
jest.mock('../../public/site-meta.json', () => ({ browse: '/browse', pages: [] }), { virtual: true })
jest.mock('next/router', () => ({ useRouter: jest.fn() }))


test('test_ribbon_pages_are_the_top_level_in_order', () => {
  const meta = { index: 'Home', projects: 'Projects', guide: { title: 'Guide' }, browse: { display: 'hidden' }, gone: 'Gone' }
  const pages = [{ url: '/' }, { url: '/guide', name: 'All' }, { url: '/projects/one', name: 'One' }, { url: '/browse' }]
  expect(ribbon_links('pages', meta, pages)).toEqual([
    { name: 'Projects', href: '/projects/one/', under: '/projects/' }, { name: 'Guide', href: '/guide/', under: '/guide/' },
  ])
})

test('test_no_links_no_ribbon', () => {
  useRouter.mockReturnValue({ asPath: '/' })
  expect(render(<Ribbon links={[]} />).container.querySelector('nav')).toBeNull()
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

test('test_the_pages_listing_is_in_no_section_unless_a_link_opens_it', () => {
  const docs = { name: 'Docs', href: '/docs/', pages: 'all' }
  const current = (asPath, links) => {
    useRouter.mockReturnValue({ asPath })
    return [...render(<Ribbon links={links} />).container.querySelectorAll('[aria-current]')].map(a => a.textContent)
  }
  expect(current('/guide/', [docs])).toEqual(['Docs'])
  expect(current('/browse/?q=a', [docs])).toEqual([])
  expect(current('/browse/', [docs, { name: 'Pages', href: '/browse/' }])).toEqual(['Pages'])
})

test('test_the_hub_is_an_icon_of_the_navbar_in_the_same_tab', () => {
  const { container } = render(<HubLink />)
  const link = container.querySelector('a')
  expect([link.getAttribute('href'), link.title, link.target]).toEqual(['/', 'Hub', ''])
})
