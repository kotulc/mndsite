import { render, screen } from '@testing-library/react'
import SiteFooter, { SiteFooterLayout } from '../../components/SiteFooter'
import siteConfig from '../../site.config'

jest.mock('../../site.config', () => ({ title: 'testsite', footer: '', credit: true }))


afterEach(() => {
  siteConfig.footer = ''
  siteConfig.credit = true
  delete siteConfig.icon
  delete siteConfig.support
  jest.restoreAllMocks()
})

test('the support banner renders its configured link text', () => {
  siteConfig.support = { title: 'Support the project', url: 'https://example.com/support' }
  render(<SiteFooterLayout />)
  expect(screen.getByRole('link', { name: 'Support the project' })).toHaveAttribute('href', 'https://example.com/support')
})

test.each([[true, 1], [false, 0]])('test_site_footer_credit_%s', (credit, count) => {
  /** The MndSite credit links back unless `credit: false`. */
  siteConfig.credit = credit
  render(<SiteFooter />)
  expect(screen.queryAllByRole('link', { name: 'Built with MndSite' })).toHaveLength(count)
})

test('a site can credit another in its place', () => {
  siteConfig.credit = { title: 'Powered by Example', url: 'https://example.com/' }
  render(<SiteFooter />)
  expect(screen.getByRole('link', { name: 'Powered by Example' })).toHaveAttribute('href', 'https://example.com/')
  expect(screen.queryByRole('link', { name: 'Built with MndSite' })).toBeNull()
})

test('test_site_footer_custom_text', () => {
  /** A configured footer string is shown. */
  siteConfig.footer = 'Custom credits'
  render(<SiteFooter />)
  expect(screen.getByText('Custom credits')).toBeInTheDocument()
})

test('the configured icon appears above the footer text and updated date', () => {
  siteConfig.icon = '/assets/mnd.svg'
  siteConfig.footer = 'Custom credits'
  const buildTime = '2026-01-02T15:04:00.000Z'
  jest.replaceProperty(process, 'env', {
    ...process.env, NEXT_PUBLIC_BASE_PATH: '/project', NEXT_PUBLIC_BUILD_TIME: buildTime,
  })

  const { container } = render(<SiteFooter />)
  const [icon, text, updated] = container.firstElementChild.children
  expect(icon.style.getPropertyValue('--site-icon')).toBe('url("/project/assets/mnd.svg")')
  expect(icon.style.width).toBe('44px')
  expect(icon).toHaveClass('site-footer-icon', 'site-icon-mask')
  expect(text).toHaveTextContent(/^Custom credits$/)
  expect(updated).toHaveAttribute('datetime', buildTime)
  expect(updated).toHaveTextContent('Updated January 2, 2026')
})

test('a custom footer icon keeps its own colors', () => {
  siteConfig.icon = '/assets/custom.svg'
  const { container } = render(<SiteFooter />)
  expect(container.querySelector('img')).toHaveClass('site-footer-icon', { exact: true })
})
