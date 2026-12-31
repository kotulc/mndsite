import { render, screen } from '@testing-library/react'
import Profile, { profile_tree } from '../../components/Profile'
import siteConfig from '../../site.config'

jest.mock('../../site.config', () => ({ title: 'Me', profile: { picture: '/assets/me.png', name: 'Me', links: [{ title: 'Code', url: 'https://github.com/me', icon: 'github' }], groups: [{ title: 'Studies', url: '/work', links: [{ title: 'Cell', url: 'https://cell.test/', icon: 'https://cell.test/a.svg' }, { title: 'Here', url: '/work/a', icon: '/assets/k.svg' }] }], email: 'me@a.test', pages: ['work'] } }), { virtual: true })
jest.mock('../../public/site-meta.json', () => ({ pages: [{ url: '/', name: 'Home' }, { url: '/work', name: 'Work' }, { url: '/work/b', name: 'B' }, { url: '/work/a', name: 'A' }, { url: '/work/a/deep', name: 'Deep' }] }), { virtual: true })
jest.mock('next/router', () => ({ useRouter: () => ({ route: '/' }) }))


test('test_a_profile_lists_its_links_and_groups_then_the_pages_of_its_folders_in_order', () => {
  const { container } = render(<Profile />)
  expect(screen.getAllByRole('link').map(a => a.textContent)).toEqual(['me@a.test', 'Code', 'Studies', 'Cell', 'Here', 'Work', 'B', 'A'])
  // A site's own icon is painted in the colour of the words
  expect([...container.querySelectorAll('.site-icon-mask')].map(e => e.style.getPropertyValue('--site-icon'))).toEqual(['url("https://cell.test/a.svg")', 'url("/assets/k.svg")'])
})

test('test_beside_a_page_alone_is_the_profile_or_nothing_and_the_page_stays_known', () => {
  const page = { kind: 'MdxPage', name: 'index', route: '/' }
  const map = [{ kind: 'Meta', data: { index: { title: 'Home', theme: { toc: false } } } }, page]
  const [meta, kept] = profile_tree(map, page)
  expect(kept).toBe(page)
  expect(Object.keys(meta.data)).toEqual(['site-profile', 'index'])
  expect(meta.data.index).toEqual({ title: 'Home', theme: { toc: false }, display: 'hidden' })
  siteConfig.profile = null
  expect(Object.keys(profile_tree(map, page)[0].data)).toEqual(['index'])
})
