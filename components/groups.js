/**
 * The ribbon's groups: each link of it leads to a collection of pages, and beside one of them the tree lists that
 * collection alone. A link's group is the folder it opens, or the `pages` it lists, wherever they are kept.
 */

const bare = path => `/${String(path).replace(/[?#].*$/, '').replace(/^\/+|\/+$/g, '')}`
const within = (path, root) => path === root || root !== '/' && path.startsWith(`${root}/`)


export function group_of(links, path) {
  /** The link whose group holds a page: the one that names the nearest place above it. */
  const at = bare(path)
  // A page listed by one group has left the folder it is kept in
  const held = links.flatMap(link => (link.pages ?? [link.under ?? link.href]).map(place => ({ link, root: bare(place) })))
    .filter(({ root }) => within(at, root))
  return held.sort((a, b) => b.root.length - a.root.length)[0]?.link ?? null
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


export function grouped(page_map, links, path) {
  /** The page map with one group's pages alone, in the group's order; whole for a page in no group. */
  const link = group_of(links, path)
  if (!link) return page_map
  if (!link.pages) {
    const folder = find(page_map, bare(link.under ?? link.href))
    // A page alone is no group: beside it the tree is the whole site's
    if (!folder?.children) return page_map
    // A page kept here that another group lists is that group's
    const away = links.filter(other => other !== link).flatMap(other => other.pages ?? []).map(bare)
    return folder.children.filter(item => !away.includes(item.route))
  }
  return only(page_map, link.pages.map(bare))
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
