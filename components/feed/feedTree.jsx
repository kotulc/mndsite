/** The tree beside a listing of several sites, the Feed or a search of all sites: everything, then each site and how much of it is
 *  there. The feed's own posts are in the feed, as every other site's are, and not in the tree. */
import useFeed from './useFeed'
import useResults from '../useResults'
import siteConfig from '../../site.config'
import siteMeta from '../../public/site-meta.json'

const PATH = siteConfig.feed?.network && siteConfig.network ? siteConfig.feed.path?.replace(/(.)\/+$/, '$1') : ''


export function tree_of(page_map, { label, sites, total = sites.reduce((n, [, count]) => n + count, 0), site, name = 'All sites', link, here = true }) {
  /** `page_map` with a link for each of `sites`, a `[name, count]` each, in place of its pages, which stay known but unlisted, and of its
   *  folders, which cannot be unlisted; over them, the `label`. */
  const row = (title, count, picked) => <span className="feed-site" aria-current={picked ? 'page' : undefined}><span>{title}</span><span className="mnd-count">{count}</span></span>
  // What a page's own entry says of its layout still holds
  const said = page_map.find(item => item.kind === 'Meta')?.data ?? {}
  const pages = page_map.filter(item => item.kind !== 'Meta' && item.kind !== 'Folder')
  return [{ kind: 'Meta', data: {
    'feed-sites': { type: 'separator', title: label },
    'feed-all': { title: row(name, total, here && !site), href: link('') },
    ...Object.fromEntries(sites.map(([title, count]) => [`feed-${title}`, { title: row(title, count, site === title), href: link(title) }])),
    ...Object.fromEntries(pages.map(({ name }) => [name, { ...(typeof said[name] === 'object' && said[name]), display: 'hidden' }])),
  } }, ...pages]
}


function counted(entries, site) {
  /** Each site and its entries: this one first, as in a search, then by name. The one picked is there with none. */
  const counts = new Map(site ? [[site, 0]] : [])
  for (const { entry } of entries) counts.set(entry.site, (counts.get(entry.site) ?? 0) + 1)
  return [...counts].sort(([a], [b]) => (b === siteConfig.title) - (a === siteConfig.title) || a.localeCompare(b))
}


export default function useListingTree(page_map, route) {
  const in_feed = !!PATH && (route === PATH || (PATH !== '/' && route.startsWith(`${PATH}/`)))
  const feed = useFeed(in_feed)
  const found = useResults()
  if (in_feed) return tree_of(page_map, { label: 'Feed Pages', sites: counted(feed.all, feed.site), site: feed.site, link: feed.link, here: route === PATH })
  if (route === siteMeta.browse && found.searched) return tree_of(page_map, { label: 'Search Pages', site: found.site, link: found.link, ...(found.everywhere
    ? { sites: found.groups.map(({ name, rows }) => [name, rows.length]) }
    : { name: siteConfig.title, total: found.groups[0]?.rows.length ?? 0, sites: [] }) })
  return page_map
}
