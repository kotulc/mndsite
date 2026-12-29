/** The feed's entries and what narrows them. All of it is in the address, so the list and the sidebar's blocks agree:
 *  `tag`, `media`, `sort=oldest`, and `updates=off` to leave out what changed on the network's other sites. */
import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/router'
import { single } from '../useListingSearch'
import { entryMediaType } from './Feed'
import { normalize_tags } from './card-meta.mjs'
import { labelled, query_labels } from '../labels'
import { found } from '../pageSearch'
import { network_news } from '../activity.mjs'
import entries from '../../public/post-feed.json'
import siteConfig from '../../site.config'

const row_of = entry => {
  const chips = (entry.facets || []).flatMap(({ name, values }) =>
    (name === 'tags' ? normalize_tags(values) : values.map(String)).map(term => ({ facet: name, term })))
  return { entry, name: entry.title, ...labelled(chips), media: entry.update ? '' : entryMediaType(entry) }
}
const own = entries.map(row_of)
const by_date = (a, b) => b.entry.date.localeCompare(a.entry.date)


export default function useFeed() {
  const [news, setNews] = useState([])
  useEffect(() => {
    if (!siteConfig.feed?.network) return undefined
    let live = true
    network_news(siteConfig.network).then(all => live && setNews(all.map(row_of)))
    return () => { live = false }
  }, [])

  const router = useRouter()
  const { pathname, query } = router
  const labels = useMemo(() => query_labels(query), [router.asPath, router.isReady])
  const media = single(query.media)
  const updates = query.updates !== 'off'
  const oldest = query.sort === 'oldest'

  const everything = useMemo(() => news.length ? [...own, ...news].sort(by_date) : own, [news])
  const posts = useMemo(() => updates ? everything : everything.filter(({ entry }) => !entry.update), [everything, updates])
  const shown = useMemo(() => found(posts, { labels }).filter(post => !media || post.media === media), [posts, labels, media])

  const update = changes => {
    const next = { ...query, ...changes }
    for (const key of Object.keys(next)) if (!next[key]?.length) delete next[key]
    router.push({ pathname, query: next }, undefined, { shallow: true, scroll: false })
  }
  const toggle = picked => {
    const without = labels.filter(l => l.key !== picked.key)
    update({ facet: '', tag: (without.length < labels.length ? without : [...labels, picked]).map(l => l.key) })
  }
  return { posts, shown, labels, media, updates, oldest, update, toggle, has_updates: everything.some(({ entry }) => entry.update) }
}
