import { group_of, grouped } from '../../components/groups'

const page = route => ({ kind: 'MdxPage', name: route.split('/').at(-1) || 'index', route })
const MAP = [
  { kind: 'Meta', data: { index: { title: 'Home', display: 'hidden' }, tools: 'Tools', net: 'Network', guide: 'The guide' } },
  page('/'), page('/guide'),
  { kind: 'Folder', name: 'tools', route: '/tools', children: [{ kind: 'Meta', data: { index: 'All', one: 'One' } }, { ...page('/tools'), name: 'index' }, page('/tools/one')] },
  { kind: 'Folder', name: 'net', route: '/net', children: [{ kind: 'Meta', data: { index: 'All', join: 'Join it' } }, { ...page('/net'), name: 'index' }, page('/net/join')] },
]
const LINKS = [{ name: 'Home', href: '/' }, { name: 'Tools', href: '/tools/' }, { name: 'Network', href: '/net/' }, { name: 'Docs', href: '/guide/', pages: ['guide', 'net/join'] }]
const routes = map => map.filter(item => item.kind !== 'Meta').map(item => item.route)


test('a page is in the group that names the nearest place above it', () => {
  const name = path => group_of(LINKS, path)?.name
  expect(['/', '/tools/one/', '/net/', '/net/join/?a#b', '/guide', '/toolset/'].map(name)).toEqual(['Home', 'Tools', 'Network', 'Docs', 'Docs', undefined])
})

test('the tree beside a page is its own group alone', () => {
  expect(routes(grouped(MAP, LINKS, '/tools/one'))).toEqual(['/tools', '/tools/one'])
  // What another group lists has left its folder
  expect(routes(grouped(MAP, LINKS, '/net'))).toEqual(['/net'])
  const docs = grouped(MAP, LINKS, '/net/join')
  expect(routes(docs)).toEqual(['/guide', '/net/join'])
  expect(Object.values(docs[0].data)).toEqual(['The guide', 'Join it'])
})

test('a group of several folders keeps each as it is', () => {
  const links = [{ name: 'All', href: '/tools/', pages: ['tools', 'net'] }]
  const [meta, tools, net] = grouped(MAP, links, '/net/join')
  expect([tools.route, routes(tools.children), net.route]).toEqual(['/tools', ['/tools', '/tools/one'], '/net'])
  expect(Object.values(meta.data)).toEqual(['Tools', 'Network'])
})

test('a page in no group has the whole tree', () => {
  expect(grouped(MAP, LINKS, '/elsewhere')).toBe(MAP)
  expect(grouped(MAP, [], '/tools')).toBe(MAP)
  // Nor is a page alone a group
  expect(grouped(MAP, [{ href: '/guide/' }], '/guide')).toBe(MAP)
})
