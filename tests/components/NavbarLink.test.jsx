import { render } from '@testing-library/react'
import { useRouter } from 'next/router'
import NavbarLink from '../../components/NavbarLink'

jest.mock('next/router', () => ({ useRouter: jest.fn() }))


function current(asPath, href) {
  useRouter.mockReturnValue({ asPath })
  const { container } = render(<NavbarLink name="Link" href={href} />)
  return container.querySelector('a').getAttribute('aria-current')
}


test('test_navbar_link_is_current_on_its_page_and_pages_under_it', () => {
  expect(current('/blog/', '/blog/')).toBe('page')
  expect(current('/blog/first/?q=a#top', '/blog/')).toBe('page')
  expect(current('/blogging/', '/blog/')).toBeNull()
  expect(current('/', '/blog/')).toBeNull()
  expect(current('/blog/', '/')).toBeNull()
})

test('test_navbar_link_outside_opens_a_new_tab', () => {
  useRouter.mockReturnValue({ asPath: '/' })
  const { container } = render(<NavbarLink name="Out" href="https://example.com/" />)
  expect(container.querySelector('a').getAttribute('target')).toBe('_blank')
})
