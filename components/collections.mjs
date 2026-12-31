/**
 * The ribbon's collections: each of its links leads to one, a set of pages apart from every other. Beside a page the tree and the
 * links to the next page keep to its own. A link's collection is the folder or the page it opens, or the `pages` it lists, wherever
 * they are kept; `all` is every page no other link has. The build holds a site to it (`check`, called by scripts/ingest.js).
 */

const bare = path => `/${String(path).replace(/[?#].*$/, '').replace(/^\/+|\/+$/g, '')}`
const within = (path, root) => path === root || root !== '/' && path.startsWith(`${root}/`)


export function collection_of(links, path) {
  /** The link whose collection holds a page: the one that names the nearest place above it. */
  const at = bare(path)
  // A page listed by one collection has left the folder it is kept in
  const held = links.filter(link => link.pages !== 'all').flatMap(link => (link.pages ?? [link.under ?? link.href]).map(place => ({ link, root: bare(place) })))
    .filter(({ root }) => within(at, root))
  return held.sort((a, b) => b.root.length - a.root.length)[0]?.link ?? links.find(link => link.pages === 'all') ?? null
}


function find(items, route) {
  /** A page or folder of the page map, by its route; a folder before its own first page. */
  for (const item of items) {
    if (item.route === route) return item
    if (item.children && within(route, item.route)) return find(item.children, route)
  }
  return null
}

const meta_of = items => items.find(item => item.kind === 'Meta')?.data ?? {}


export function ordered(page_map, orders = {}, folder = '/') {
  /** The page map with its numbered folders (years) in the site's own order: an object always lists whole numbers first, smallest
   *  first, so there each is called something else. */
  if (!Object.keys(orders).length) return page_map
  const deep = page_map.map(item => item.children ? { ...item, children: ordered(item.children, orders, item.route) } : item)
  const order = orders[folder]
  if (!order) return deep
  const said = meta_of(deep)
  const called = name => /^\d+$/.test(name) ? `n${name}` : name
  return deep.map(item => item.kind === 'Meta' ? { ...item, data: Object.fromEntries(order.filter(name => name in said).map(name => [called(name), said[name]])) }
    : { ...item, name: called(item.name) })
}


export function collected(page_map, links, path) {
  /** The page map with one collection's pages alone, in its order. Without a ribbon the whole site is one. A page in none, which the
   *  build warns of, keeps to the folder it is in. */
  const link = collection_of(links, path)
  if (!link) return links.length && find(page_map, `/${bare(path).split('/')[1]}`)?.children || page_map
  const others = links.filter(other => other !== link)
  if (link.pages === 'all') {
    const away = others.flatMap(other => other.pages ?? [other.under ?? other.href]).map(bare)
    const kept = page_map.filter(item => !away.includes(item.route))
    // A name left in the list of names is shown, page or no page
    const names = new Set(kept.map(item => item.name))
    return kept.map(item => item.kind === 'Meta' ? { ...item, data: Object.fromEntries(Object.entries(item.data).filter(([name]) => names.has(name))) } : item)
  }
  const place = bare(link.under ?? link.href)
  const folder = !link.pages && find(page_map, place)?.children
  if (!folder) return only(page_map, link.pages?.map(bare) ?? [place])
  // A page kept here that another collection lists is that one's
  const away = others.flatMap(other => other.pages ?? []).map(bare)
  return folder.filter(item => !away.includes(item.route))
}


export function alone(page_map) {
  /** The one page of a page map with no other in it: beside it, a list would only say its name again. */
  const said = meta_of(page_map)
  const shown = page_map.filter(item => item.kind !== 'Meta' && said[item.name]?.display !== 'hidden')
  return shown.length === 1 && !shown[0].children ? shown[0] : null
}


export function check(links, urls, apart = []) {
  /** What keeps the ribbon's links from being collections: `wrong`, which fails the build, and `loose`, the pages in none. The pages
   *  `apart` have a way in of their own, as the feed has its icon. */
  const there = place => urls.some(url => within(bare(url), place))
  const wrong = []
  const owner = new Map()
  for (const link of links) {
    for (const place of link.pages === 'all' ? ['all'] : (link.pages ?? [link.href]).map(bare)) {
      if (owner.has(place)) wrong.push(`${place === 'all' ? "'pages: all'" : `'${place}'`} is in two collections, ${owner.get(place)} and ${link.name}`)
      else owner.set(place, link.name)
      if (link.pages && place !== 'all' && !there(place)) wrong.push(`${link.name} lists '${place}', which is no page or folder`)
    }
    const opened = collection_of(links, link.href)
    if (opened && opened !== link && !owner.has(bare(link.href))) wrong.push(`${link.name} opens '${link.href}', a page of ${opened.name}`)
    else if (!opened) wrong.push(`${link.name} opens '${link.href}', which is not one of its pages`)
  }
  const loose = links.length ? urls.filter(url => bare(url) !== '/' && !apart.some(place => within(bare(url), bare(place))) && !collection_of(links, url)) : []
  return { wrong, loose }
}


function only(page_map, routes) {
  /** The pages and folders at these routes as one level, each called what its own folder calls it. */
  const found = routes.flatMap(route => {
    const item = find(page_map, route)
    if (!item) return []
    const above = route.replace(/\/[^/]*$/, '')
    const said = meta_of(above ? find(page_map, above)?.children ?? [] : page_map)[item.name]
    // Two of one name in different folders are told apart by their route
    const name = route.slice(1).replaceAll('/', '-') || 'index'
    return [{ item: { ...item, name }, said }]
  })
  return [{ kind: 'Meta', data: Object.fromEntries(found.map(({ item, said }) => [item.name, said ?? item.name])) }, ...found.map(({ item }) => item)]
}
