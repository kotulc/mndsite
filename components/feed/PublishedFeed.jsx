import { single } from '../useListingSearch'
import { useSiteSearch } from '../SiteSearch'
import Feed, { entryMediaType } from './Feed'
import { normalize_tags } from './card-meta.mjs'
import PageLabelFilter, { pageLabelOptions, pageLabelSelection } from '../PageLabelFilter'
import entries from '../../public/post-feed.json'
import siteConfig from '../../site.config'

const posts = entries.map(entry => {
  // Every facet's labels, filterable as on the Pages listing
  const chips = (entry.facets || []).flatMap(({ name, values }) =>
    (name === 'tags' ? normalize_tags(values) : values.map(String)).map(term => ({ facet: name, term })))
  const filters = new Set(chips.map(({ facet, term }) => JSON.stringify([facet, term])))
  const searchable = [
    entry.title, entry.summary, entry.body, entry.site,
    ...entry.facets.flatMap(facet => facet.values),
    ...entry.sources.flatMap(source => [source.title, source.publisher, source.url]),
  ].filter(Boolean).join('\n').toLowerCase()
  return { entry, chips, filters, media: entryMediaType(entry), searchable }
})
const options = pageLabelOptions(posts.map(post => post.chips))
const mediaTypes = [...new Set(posts.map(post => post.media))].sort()

export default function PublishedFeed() {
  const { query, text, update } = useSiteSearch()
  const selection = pageLabelSelection(query)
  const media = single(query.media)
  const oldest = query.sort === 'oldest'
  const term = text.trim().toLowerCase()
  const visible = posts.filter(post => (!selection.key || post.filters.has(selection.key)) &&
    (!media || post.media === media) && (!term || post.searchable.includes(term)))
  if (oldest) visible.sort((a, b) => a.entry.date.localeCompare(b.entry.date))

  return <section className="published-feed" aria-label="Published posts">
    <div className="feed-controls" role="group" aria-label="Filter posts">
      {(options.size > 0 || selection.key) &&
        <PageLabelFilter options={options} selection={selection} update={update} />}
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
      {(text || selection.key || media || oldest) && <button type="button" onClick={() =>
        update({ q: '', facet: '', tag: '', media: '', sort: '' })}>Clear</button>}
      <span className="feed-count" role="status">{visible.length} {visible.length === 1 ? 'post' : 'posts'}</span>
    </div>
    {!visible.length && <p className="feed-empty">{posts.length ? 'No posts match these filters.' : 'No published posts yet.'}</p>}
    <Feed entries={visible.map(({ entry }) => entry)} defaultSource={siteConfig.title} linkCards />
  </section>
}
