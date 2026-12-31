/** The feed's entries and what narrows them. All of it is in the address, so the list and the sidebar's blocks agree:
 *  `tag`, `media`, `site` and `sort=oldest`. A kind of entry is a post's medium, or every `post`, or every `update` of the network's other sites. */
import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/router'
import { single } from '../useListingSearch'
import { entryMediaType, MEDIA_NAMES } from './Feed'
import { normalize_tags } from './card-meta.mjs'
import { labelled, query_labels } from '../labels'
import { chips_of, found } from '../pageSearch'
import { field_label } from '../facets'
import { network_news } from '../activity.mjs'
import entries from '../../public/post-feed.json'
import siteConfig from '../../site.config'

const row_of = entry => {
  const chips = (entry.facets || []).flatMap(({ name, values }) =>
    (name === 'tags' ? normalize_tags(values) : values.map(String)).map(term => ({ facet: name, term })))
  return { entry, name: entry.title, ...labelled(chips), media: entry.update ? '' : entryMediaType(entry) }
}
export const KINDS = { post: 'Posts', ...MEDIA_NAMES, update: 'Site updates' }
const is = kind => ({ entry, media }) => !kind || media === kind || kind === (entry.update ? 'update' : 'post')
const own = entries.map(entry => row_of({ ...entry, site: entry.site || siteConfig.title }))
const by_date = (a, b) => b.entry.date.localeCompare(a.entry.date)


export default function useFeed(wanted = true) {
  /** `wanted` is false where no feed is shown, so that nothing is asked of the network. */
  const [news, setNews] = useState([])
  useEffect(() => {
    if (!wanted || !siteConfig.feed?.network || !siteConfig.network) return undefined
    let live = true
    network_news(siteConfig.network).then(all => live && setNews(all.map(entry => row_of({ ...entry, facets: chips_of(entry.tags).map(({ term, facet, group }) => ({ name: facet, label: field_label(group), values: [term] })) }))))
    return () => { live = false }
  }, [wanted])

  const router = useRouter()
  const { pathname, query } = router
  const labels = useMemo(() => query_labels(query), [router.asPath, router.isReady])
  // An older address left updates out by `updates=off`
  const media = single(query.media) || (query.updates === 'off' ? 'post' : '')
  const site = single(query.site)
  const oldest = query.sort === 'oldest'

  const everything = useMemo(() => news.length ? [...own, ...news].sort(by_date) : own, [news])
  // `all`: what the tags and the kind leave of every site, which the tree counts
  const tagged = useMemo(() => found(everything, { labels }), [everything, labels])
  const all = useMemo(() => tagged.filter(is(media)), [tagged, media])
  const here = ({ entry }) => !site || entry.site === site
  const shown = useMemo(() => all.filter(here), [all, site])
  const kinds = useMemo(() => {
    const posts = tagged.filter(here)
    const mediums = new Set(posts.map(post => post.media).filter(Boolean))
    // Posts are told apart from updates, and by their medium where there are several
    const offered = Object.keys(KINDS).filter(kind => kind === media || (kind in MEDIA_NAMES ? mediums.size > 1 && mediums.has(kind) : posts.some(({ entry }) => entry.update) && posts.some(is(kind))))
    return offered.length ? [['', 'Everything', posts.length], ...offered.map(kind => [kind, KINDS[kind], posts.filter(is(kind)).length])] : []
  }, [tagged, site, media])

  const update = changes => {
    const next = { ...query, media, updates: '', ...changes }
    for (const key of Object.keys(next)) if (!next[key]?.length) delete next[key]
    router.push({ pathname, query: next }, undefined, { shallow: true, scroll: false })
  }
  const toggle = picked => {
    const without = labels.filter(l => l.key !== picked.key)
    update({ facet: '', tag: (without.length < labels.length ? without : [...labels, picked]).map(l => l.key) })
  }
  const link = to => {
    const words = new URLSearchParams([...labels.map(l => ['tag', l.key]), ...(media ? [['media', media]] : []), ...(oldest ? [['sort', 'oldest']] : []), ...(to ? [['site', to]] : [])])
    return `${siteConfig.feed.path.replace(/\/+$/, '')}/${words.size ? `?${words}` : ''}`
  }
  return { everything, all, shown, site, labels, kinds, media, oldest, update, toggle, link }
}
