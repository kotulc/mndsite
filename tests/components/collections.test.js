import { alone, check, collected, collection_of, ordered } from '../../components/collections.mjs'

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
  const name = path => collection_of(LINKS, path)?.name
  expect(['/', '/tools/one/', '/net/', '/net/join/?a#b', '/guide', '/toolset/'].map(name)).toEqual(['Home', 'Tools', 'Network', 'Docs', 'Docs', undefined])
})

test('the tree beside a page is its own group alone', () => {
  expect(routes(collected(MAP, LINKS, '/tools/one'))).toEqual(['/tools', '/tools/one'])
  // What another group lists has left its folder
  expect(routes(collected(MAP, LINKS, '/net'))).toEqual(['/net'])
  const docs = collected(MAP, LINKS, '/net/join')
  expect(routes(docs)).toEqual(['/guide', '/net/join'])
  expect(Object.values(docs[0].data)).toEqual(['The guide', 'Join it'])
})

test('a group of several folders keeps each as it is', () => {
  const links = [{ name: 'All', href: '/tools/', pages: ['tools', 'net'] }]
  const [meta, tools, net] = collected(MAP, links, '/net/join')
  expect([tools.route, routes(tools.children), net.route]).toEqual(['/tools', ['/tools', '/tools/one'], '/net'])
  expect(Object.values(meta.data)).toEqual(['Tools', 'Network'])
})

test('a page alone is a collection too, with nothing else beside it', () => {
  expect(routes(collected(MAP, LINKS, '/'))).toEqual(['/'])
  expect(routes(collected(MAP, [{ href: '/guide/' }], '/guide'))).toEqual(['/guide'])
})

test('without a ribbon the whole site is one, and a page in none keeps to its folder', () => {
  expect(collected(MAP, [], '/tools')).toBe(MAP)
  expect(routes(collected(MAP, [{ href: '/guide/' }], '/tools/one'))).toEqual(['/tools', '/tools/one'])
  expect(collected(MAP, LINKS, '/elsewhere')).toBe(MAP)
})

test('a page is alone where nothing else is listed with it', () => {
  expect(alone(collected(MAP, [{ href: '/guide/' }], '/guide')).route).toBe('/guide')
  expect(alone(collected(MAP, LINKS, '/net/join'))).toBeNull()
  // One hidden from the list doesn't count, and a folder is no page
  expect(alone([MAP[0], page('/'), page('/guide')])?.route).toBe('/guide')
  expect(alone(collected(MAP, [{ href: '/x/', pages: ['tools'] }], '/tools'))).toBeNull()
})

test('the build is told what overlaps, what is not there and what is left out', () => {
  const urls = ['/', '/guide', '/tools', '/tools/one', '/net', '/net/join', '/news/first']
  expect(check(LINKS, urls, ['/news/'])).toEqual({ wrong: [], loose: [] })
  expect(check(LINKS, urls).loose).toEqual(['/news/first'])
  const wrong = (...links) => check(links, urls).wrong
  expect(wrong({ name: 'A', href: '/tools/' }, { name: 'B', href: '/guide/', pages: ['guide', 'tools'] })).toEqual(["'/tools' is in two collections, A and B"])
  expect(wrong({ name: 'A', href: '/guide/', pages: ['guide', 'gone'] })).toEqual(["A lists '/gone', which is no page or folder"])
  expect(wrong({ name: 'A', href: '/net/', pages: ['net'] }, { name: 'B', href: '/net/join/', pages: ['guide'] })).toEqual(["B opens '/net/join/', a page of A"])
  expect(wrong({ name: 'A', href: '/', pages: ['guide'] })).toEqual(["A opens '/', which is not one of its pages"])
  expect(wrong({ name: 'A', href: '/', pages: 'all' }, { name: 'B', href: '/net/', pages: 'all' })[0]).toMatch('two collections')
})

test('a link to all has what no other link has', () => {
  const links = [{ name: 'About', href: '/' }, { name: 'Tools', href: '/tools/' }, { name: 'Docs', href: '/guide/', pages: 'all' }]
  const docs = collected(MAP, links, '/net/join')
  expect(routes(docs)).toEqual(['/guide', '/net'])
  expect(docs[0].data).toEqual({ net: 'Network', guide: 'The guide' })
})

test('folders named by a year keep the order they were given', () => {
  const year = name => ({ kind: 'Folder', name, route: `/log/${name}`, children: [{ kind: 'Meta', data: {} }] })
  const log = [{ kind: 'Folder', name: 'log', route: '/log', children: [{ kind: 'Meta', data: { 2020: '2020', 2023: '2023', about: 'About' } }, year('2020'), year('2023'), page('/log/about')] }]
  const [{ children: [meta, first] }] = ordered(log, { '/log': ['2023', 'about', '2020'] })
  expect(Object.values(meta.data)).toEqual(['2023', 'About', '2020'])
  expect(first.name in meta.data).toBe(true)
  expect(ordered(log, {})).toBe(log)
})
