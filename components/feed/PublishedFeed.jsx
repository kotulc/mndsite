/** The Feed: the selected posts, narrowed by the labels, media and order in its address. */
import { useMemo } from 'react'
import { useRouter } from 'next/router'
import { single } from '../useListingSearch'
import Feed, { entryMediaType } from './Feed'
import { normalize_tags } from './card-meta.mjs'
import LabelRow from '../LabelRow'
import { labelled, query_labels } from '../labels'
import { found } from '../pageSearch'
import entries from '../../public/post-feed.json'
import siteConfig from '../../site.config'

const posts = entries.map(entry => {
  const chips = (entry.facets || []).flatMap(({ name, values }) =>
    (name === 'tags' ? normalize_tags(values) : values.map(String)).map(term => ({ facet: name, term })))
  return { entry, ...labelled(chips), media: entryMediaType(entry) }
})
const mediaTypes = [...new Set(posts.map(post => post.media))].sort()

export default function PublishedFeed() {
  const router = useRouter()
  const { pathname, query } = router
  const labels = useMemo(() => query_labels(query), [router.asPath, router.isReady])
  const update = changes => {
    const next = { ...query, ...changes }
    for (const key of Object.keys(next)) if (!next[key]?.length) delete next[key]
    router.push({ pathname, query: next }, undefined, { shallow: true, scroll: false })
  }
  const toggle = picked => {
    const without = labels.filter(l => l.key !== picked.key)
    update({ facet: '', tag: (without.length < labels.length ? without : [...labels, picked]).map(l => l.key) })
  }
  const media = single(query.media)
  const oldest = query.sort === 'oldest'
  const visible = useMemo(() => found(posts, { labels }).filter(post => !media || post.media === media), [labels, media])
  const sorted = oldest ? [...visible].sort((a, b) => a.entry.date.localeCompare(b.entry.date)) : visible

  return <section className="published-feed" aria-label="Published posts">
    <LabelRow rows={posts} shown={visible} labels={labels} toggle={toggle} />
    <div className="feed-controls" role="group" aria-label="Filter posts">
      {(mediaTypes.length > 1 || media) && <select aria-label="Filter by media" value={media}
        onChange={event => update({ media: event.target.value })}>
        <option value="">All media</option>
        {media && !mediaTypes.includes(media) && <option value={media}>{media}</option>}
        {mediaTypes.map(value => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}
      </select>}
      <select aria-label="Sort posts" value={oldest ? 'oldest' : ''}
        onChange={event => update({ sort: event.target.value })}>
        <option value="">Newest first</option><option value="oldest">Oldest first</option>
      </select>
      <span className="feed-count" role="status">{visible.length} {visible.length === 1 ? 'post' : 'posts'}</span>
    </div>
    {!visible.length && <p className="feed-empty">{posts.length ? 'No posts match these filters.' : 'No published posts yet.'}</p>}
    <Feed entries={sorted.map(({ entry }) => entry)} defaultSource={siteConfig.title} linkCards />
  </section>
}
