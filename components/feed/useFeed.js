/** The feed page's posts and what narrows them. All of it is in the address, so the list and the sidebar's blocks agree:
 *  `view` (the tab), `tag`, `media` (a post's medium), `site` and `sort=oldest`. */
import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/router'
import { single } from '../useListingSearch'
import { entryMediaType, MEDIA_NAMES } from './Feed'
import { normalize_tags } from './card-meta.mjs'
import { labelled, query_labels } from '../labels'
import { chips_of, found } from '../pageSearch'
import { field_label } from '../facets'
import { network_commits, network_news } from '../activity.mjs'
import entries from '../../public/post-feed.json'
import siteConfig from '../../site.config'

const row_of = entry => {
  const chips = (entry.facets || []).flatMap(({ name, values }) =>
    (name === 'tags' ? normalize_tags(values) : values.map(String)).map(term => ({ facet: name, term })))
  return { entry, name: entry.title, ...labelled(chips), media: entryMediaType(entry) }
}
const SHARED = Boolean(siteConfig.posts?.network && siteConfig.network)
export const KINDS = MEDIA_NAMES
/** The tabs there are, the first where the page opens: every site's posts, this one's own, and the work on them. */
export const VIEWS = [...(SHARED ? [['feed', 'Feed']] : []), ['posts', 'Posts'], ...(siteConfig.network ? [['activity', 'Git activity']] : [])]
const own = entries.map(entry => row_of({ ...entry, site: entry.site || siteConfig.title }))
const by_date = (a, b) => b.entry.date.localeCompare(a.entry.date)
const same = (a, b) => Boolean(a && b) && a.replace(/(\.git)?\/*$/, '') === b.replace(/(\.git)?\/*$/, '')
const is_own = ({ url, repo }) => same(repo, siteConfig.repo_url) || same(url, siteConfig.rss?.site_url)


export default function useFeed(wanted = true) {
  /** `wanted` is false where no feed is shown, so that nothing is asked of the network. */
  const router = useRouter()
  const { pathname, query } = router
  const asked = single(query.view)
  const view = VIEWS.some(([key]) => key === asked) ? asked : VIEWS[0][0]

  const [news, setNews] = useState([])
  useEffect(() => {
    if (!wanted || !siteConfig.network || !SHARED && view !== 'activity') return undefined
    let live = true
    network_news(siteConfig.network).then(all => live && setNews(all))
    return () => { live = false }
  }, [wanted, view])

  const [worked, setWorked] = useState(null)
  useEffect(() => {
    if (!wanted || view !== 'activity') return undefined
    let live = true
    network_commits(siteConfig.network).then(all => live && setWorked(all.map(site => ({ ...site, own: is_own(site) })).filter(site => SHARED || site.own)))
    return () => { live = false }
  }, [wanted, view])

  const labels = useMemo(() => query_labels(query), [router.asPath, router.isReady])
  const held = single(query.media)
  const media = Object.hasOwn(KINDS, held) ? held : ''
  const site = single(query.site)
  const oldest = query.sort === 'oldest'

  const theirs = useMemo(() => news.filter(entry => !entry.update).map(entry => row_of({ ...entry, facets: chips_of(entry.tags).map(({ term, facet, group }) => ({ name: facet, label: field_label(group), values: [term] })) })), [news])
  const everything = useMemo(() => view === 'feed' && theirs.length ? [...own, ...theirs].sort(by_date) : own, [theirs, view])
  const here = ({ entry }) => view !== 'feed' || !site || entry.site === site
  // `all`: what the tags and the kind leave of every site, which the tree counts
  const tagged = useMemo(() => found(everything, { labels }), [everything, labels])
  const all = useMemo(() => tagged.filter(post => !media || post.media === media), [tagged, media])
  const shown = useMemo(() => all.filter(here), [all, site, view])
  const kinds = useMemo(() => {
    const posts = tagged.filter(here)
    const mediums = new Set(posts.map(post => post.media))
    const offered = Object.keys(KINDS).filter(kind => kind === media || mediums.size > 1 && mediums.has(kind))
    return offered.length ? [['', 'Everything', posts.length], ...offered.map(kind => [kind, KINDS[kind], posts.filter(post => post.media === kind).length])] : []
  }, [tagged, site, media, view])

  const update = changes => {
    const next = { ...query, media, ...changes }
    for (const key of Object.keys(next)) if (!next[key]?.length) delete next[key]
    router.push({ pathname, query: next }, undefined, { shallow: true, scroll: false })
  }
  const toggle = picked => {
    const without = labels.filter(l => l.key !== picked.key)
    update({ facet: '', tag: (without.length < labels.length ? without : [...labels, picked]).map(l => l.key) })
  }
  /** Where the page is kept to one site, or to none: on this tab, or from the site's own posts on the Feed. */
  const link = to => {
    const words = new URLSearchParams([...(view === 'activity' ? [['view', view]] : []), ...labels.map(l => ['tag', l.key]), ...(media ? [['media', media]] : []), ...(oldest ? [['sort', 'oldest']] : []), ...(to ? [['site', to]] : [])])
    return `${siteConfig.posts.path.replace(/\/+$/, '')}/${words.size ? `?${words}` : ''}`
  }
  /** Each site on this tab and how much of it there is. */
  const counted = view === 'activity' ? (worked ?? []).map(({ title, commits }) => [title, commits.length]) : count(view === 'feed' ? all : [])
  const repositories = worked?.filter(({ title }) => !site || title === site)
  return { everything, all, shown, counted, site, labels, kinds, media, oldest, view, news, repositories, update, toggle, link }
}


function count(posts) {
  const counts = new Map()
  for (const { entry } of posts) counts.set(entry.site, (counts.get(entry.site) ?? 0) + 1)
  return [...counts]
}
