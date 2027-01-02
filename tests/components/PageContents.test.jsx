import { render, screen, fireEvent } from '@testing-library/react'
import PageContents, { cap_name } from '../../components/PageContents'
import { useSection, find_page } from '../../components/SectionContext'
import site_config from '../../site.config'
import siteMeta from '../../public/site-meta.json'

jest.mock('../../components/SectionContext', () => ({
  useSection: jest.fn(),
  find_page: jest.fn(),
}))
jest.mock('../../public/site-meta.json', () => ({ pages: [] }))
// A block's name, without its count
const names = container => [...container.querySelectorAll('.mnd-block-name')].map(name => name.textContent)

jest.mock('../../site.config', () => ({
  title: 'My site',
  display: { toc: ['description', 'sections', 'related'] },
}))
jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ href, children, onClick, title }) => (
    <a href={href} onClick={onClick} title={title}>{children}</a>
  ),
}))

const mock_push = jest.fn(() => Promise.resolve())
const mock_replace = jest.fn(() => Promise.resolve())
jest.mock('next/router', () => ({
  useRouter: () => ({
    pathname: '/current',
    query: {},
    push: mock_push,
    replace: mock_replace,
  }),
}))

const ORDER = ['description', 'sections', 'media', 'activity', 'related']

function mock_page(page, sections = []) {
  useSection.mockReturnValue({ page: { links: [], related: [], ...page }, sections })
}

beforeEach(() => {
  site_config.related_links = []
  siteMeta.recent_posts = []
  find_page.mockReturnValue(undefined)
  mock_push.mockClear()
  mock_replace.mockClear()
})


test('test_page_contents_returns_null_without_page', () => {
  /** Nothing renders when there is no matching page (e.g. 404). */
  useSection.mockReturnValue({ page: null, sections: [] })
  const { container } = render(<PageContents order={ORDER} />)
  expect(container).toBeEmptyDOMElement()
})

test('a page that asks for it can be a PDF, with nothing said of it', () => {
  mock_page({ export: 'pdf' })
  render(<PageContents order={ORDER} />)
  expect(screen.getAllByRole('button').map(button => button.textContent)).toEqual(['PDF'])
})

test('the page header renders without a contents toggle when there is nothing to expand', () => {
  mock_page({})
  render(<PageContents order={ORDER} render_header={toggle => <header>Title{toggle}</header>} />)
  expect(screen.getByText('Title')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Info' })).not.toBeInTheDocument()
})

test('the contents toggle focuses the panel and Escape returns focus to the button', () => {
  const heading = 'A section heading long enough to wrap in the panel'
  const link = 'A related page title long enough to wrap in the panel'
  mock_page({ desc: 'Summary.', related: [{ name: link, url: '/guide' }] },
    [{ name: heading, id: 'fields', level: 2 }])

  render(<PageContents order={ORDER} render_header={toggle => toggle} />)
  const toggle = screen.getByRole('button', { name: 'Info' })
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  expect(screen.queryByRole('region', { name: 'Page contents' })).not.toBeInTheDocument()

  fireEvent.click(toggle)
  const panel = screen.getByRole('region', { name: 'Page contents' })
  expect(toggle).toHaveAttribute('aria-controls', panel.id)
  expect(toggle).toHaveAttribute('aria-expanded', 'true')
  expect(panel).toHaveFocus()
  expect(screen.queryByRole('heading', { name: 'Page contents' })).not.toBeInTheDocument()
  expect(panel).toHaveTextContent('Summary.')
  expect(screen.getByRole('link', { name: heading })).toHaveAttribute('href', '#fields')
  expect(screen.getByRole('link', { name: `My site ${link}` })).toHaveAttribute('href', '/guide')

  fireEvent.keyDown(panel, { key: 'Escape' })
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  expect(panel).not.toBeVisible()
  expect(toggle).toHaveFocus()
})

test('test_page_contents_renders_labeled_description_first', () => {
  /** The description leads the list, under its own label, when supplied. */
  mock_page({ desc: 'A page about things.' }, [{ name: 'Fields', id: 'fields', level: 2 }])
  const { container } = render(<PageContents order={ORDER} />)
  const first = container.querySelector('.page-contents > [id]').firstElementChild.parentElement
  expect(names(first)[0]).toBe('Description')
  expect(first).toHaveTextContent('A page about things.')
})

test('test_page_contents_lists_sections_with_anchors', () => {
  /** Section names link to their heading anchors; level 3+ headings indent. */
  mock_page({}, [{ name: 'Fields', id: 'fields', level: 2 }, { name: 'Nested', id: 'nested', level: 3 }])
  const { container } = render(<PageContents order={ORDER} />)
  expect(screen.getByRole('link', { name: 'Fields' })).toHaveAttribute('href', '#fields')
  expect(container.querySelector('.page-contents-sub')).toHaveTextContent('Nested')
})

test('test_page_contents_elides_long_names_but_keeps_them_on_hover', () => {
  /** A long section name renders capped; the full text stays in the title attribute. */
  const long = 'A section heading long enough to need eliding in a column'
  mock_page({}, [{ name: long, level: 2 }])
  const link = render(<PageContents order={ORDER} />).container.querySelector('.page-contents-list a')
  expect(link).toHaveAttribute('title', long)
  expect(link.textContent.trim()).toBe(cap_name(long))
  expect(link.textContent).not.toContain('column')
})

test('renders the newest posts, then related pages with outside links last', () => {
  mock_page({ links: ['https://example.com/forum', 'https://example.org/a', 'https://example.org/a#part', '/other'], link_names: { 'https://example.org/a': 'The shop' } })
  find_page.mockImplementation(href => href === '/other' ? { name: 'Other', url: '/other' } : undefined)
  site_config.related_links = [
    { name: 'Forum', href: 'https://example.com/forum' },
    { name: 'Project guide', href: '/guide/' },
  ]
  siteMeta.recent_posts = [{ name: 'New post', href: '/new' }]
  const { container } = render(<PageContents order={ORDER} />)
  expect(names(container)).toEqual(['Activity', 'Related'])
  expect([...container.querySelectorAll('a')].map(link => link.textContent))
    .toEqual(['New post', 'My siteOther', 'My siteProject guide', 'example.comforum', 'example.orgThe shop'])
})

test('test_page_contents_omits_current_page', () => {
  /** Neither Related Pages nor Recent Posts lists the page being read. */
  mock_page({ url: '/here', links: ['/other'] })
  find_page.mockImplementation(href => ({ name: href, url: href }))
  site_config.related_links = [{ name: 'Here', href: '/here/' }]
  siteMeta.recent_posts = [{ name: 'Here', href: '/here/' }]
  const { container } = render(<PageContents order={ORDER} />)
  expect(names(container)).toEqual(['Related'])
  expect(screen.queryByRole('link', { name: /Here/ })).not.toBeInTheDocument()
})

test('test_page_contents_link_resolves_to_page_name_not_path', () => {
  /** An outbound link that resolves to a known page shows that page's name, not its URL. */
  find_page.mockReturnValue({ name: 'Configuration', url: '/configuration' })
  mock_page({ links: ['/configuration'] })
  render(<PageContents order={ORDER} />)
  expect(screen.getByText('Configuration')).toBeInTheDocument()
  expect(screen.queryByText('/configuration')).not.toBeInTheDocument()
})

test('test_page_contents_external_link_shows_hostname', () => {
  /** Intentional external markdown links show the hostname, not the raw URL. */
  mock_page({ links: ['https://example.com/path'] })
  render(<PageContents order={ORDER} />)
  expect(screen.getByText('example.com').closest('a')).toHaveAttribute('href', 'https://example.com/path')
})

test('test_page_contents_external_links_on_one_host_are_told_apart', () => {
  /** Several links to one host each say where they go, as one linked once does. */
  mock_page({ links: ['https://example.com/', 'https://example.com/a/one', 'https://example.com/two/', 'https://other.org/x'] })
  const { container } = render(<PageContents order={ORDER} />)
  expect([...container.querySelectorAll('.page-contents-related a')].map(link => link.textContent))
    .toEqual(['example.comHome', 'example.comone', 'example.comtwo', 'other.orgx'])
})

test('test_page_contents_drops_unresolved_internal_and_fragments', () => {
  /** Fragment-only / unresolved internal paths are not shown in Related. */
  mock_page({ links: ['#theme', '/missing-page'] })
  render(<PageContents order={ORDER} />)
  expect(screen.queryByText('#theme')).not.toBeInTheDocument()
  expect(screen.queryByText('/missing-page')).not.toBeInTheDocument()
})

test('test_page_contents_links_and_related_share_one_section', () => {
  /** Internal links and frontmatter recommendations share one block. */
  find_page.mockReturnValue({ name: 'Styling', url: '/features/styling' })
  mock_page({ links: ['/features/styling'], related: [{ name: 'Metadata', url: '/features/metadata' }] })
  const { container } = render(<PageContents order={ORDER} />)
  expect(names(container)).toEqual(['Related'])
  expect(container.querySelectorAll('.page-contents-related a')).toHaveLength(2)
})

test('test_page_contents_follows_the_supplied_order', () => {
  /** Omitting an element drops it; the list order is the render order. */
  mock_page({ desc: 'Summary.' }, [{ name: 'Fields', id: 'fields', level: 2 }])
  render(<PageContents order={['sections']} />)
  expect(screen.queryByText('Summary.')).not.toBeInTheDocument()
  expect(screen.getByText('Sections')).toBeInTheDocument()
})

test('test_page_contents_related_leaves_panel_open_on_click', () => {
  find_page.mockReturnValue({ name: 'Other', url: '/other' })
  mock_page({ links: ['/other'] })
  const on_close = jest.fn()
  render(<PageContents order={['related']} on_navigate={on_close} />)
  fireEvent.click(screen.getByRole('link', { name: /Other$/ }))
  expect(on_close).not.toHaveBeenCalled()
})

test('section links retain their native fragment destination when dismissing Contents', () => {
  mock_page({}, [{ name: 'Fields', id: 'fields', level: 2 }])
  const on_close = jest.fn()
  render(<PageContents order={['sections']} on_navigate={on_close} />)
  const link = screen.getByRole('link', { name: 'Fields' })
  expect(link).toHaveAttribute('href', '#fields')
  fireEvent.click(link)
  expect(on_close).toHaveBeenCalled()
})

test('a block folded stays folded on the next page', () => {
  mock_page({ desc: 'Summary.' })
  const { unmount } = render(<PageContents order={ORDER} />)
  fireEvent.click(screen.getByText('Description'))
  unmount()
  const { container } = render(<PageContents order={ORDER} />)
  expect(container.querySelector('details')).not.toHaveAttribute('open')
  localStorage.clear()
})

describe('cap_name', () => {
  const long = 'A section heading long enough to need eliding in a column'

  test('test_cap_name_leaves_short_names_untouched', () => {
    expect(cap_name('Fields')).toBe('Fields')
  })

  test('test_cap_name_elides_on_a_word_boundary', () => {
    const capped = cap_name(long)
    expect(capped.endsWith('…')).toBe(true)
    expect(long.startsWith(capped.slice(0, -1))).toBe(true)
    expect(capped).not.toMatch(/\s…$/)
  })

  test('test_cap_name_elides_a_single_long_word', () => {
    const word = 'x'.repeat(60)
    expect(cap_name(word)).toBe(`${'x'.repeat(26)}…`)
  })
})

test('every related page has one step before its name: its folder or this site, or the site it is on', () => {
  mock_page({ url: '/current', related: [{ url: '/get-started/charts', name: 'Charts' }, { url: '/about', name: 'About' }, { url: 'https://me.github.io/shop/till/', name: 'Till' }, { url: 'https://www.bank.test/', name: 'Rates' }, { url: 'https://me.github.io/shop/', name: 'Shop' }, { url: 'https://bank.test/loans/', name: 'https://bank.test/loans/' }] })
  const { container } = render(<PageContents order={['related']} />)
  expect([...container.querySelectorAll('.page-contents-related a')].map(a => a.title)).toEqual(['Get Started / Charts', 'My site / About', 'shop / Till', 'bank.test / Rates', 'me.github.io / Shop', 'bank.test / loans'])
})
