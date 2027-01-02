/** The feed page: this site's posts, with `posts.network` the Feed of every site's before them, and the work in their repositories, a tab
 *  each. What narrows a list is in the sidebar (`FeedBlocks`); over it are its size, what holds it narrow, and its order. */
import Link from 'next/link'
import Feed from './Feed'
import { FacetChip } from './FeedCard'
import GitActivity from './GitActivity'
import { normalize_tags } from './card-meta.mjs'
import useFeed, { KINDS, VIEWS } from './useFeed'
import { Held } from '../LabelRow'
import siteConfig from '../../site.config'


const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''


/** The newest post with a picture, as the front of a blog has it: its title, its picture at full width and how it begins. */
function Lead({ entry: { title, href, date, summary, cover, facets = [] } }) {
  return <article className="feed-lead">
    <h2><Link href={href}>{title}</Link></h2>
    <p className="feed-lead-meta"><time dateTime={date}>{date}</time>
      {facets.flatMap(facet => normalize_tags(facet.values).map(value => <FacetChip key={`${facet.name}:${value}`} facet={{ ...facet, value }} />))}</p>
    <Link href={href} tabIndex={-1} aria-hidden="true"><img src={/^\/(?!\/)/.test(cover.url) ? BASE + cover.url : cover.url} alt="" /></Link>
    {summary && <p>{summary}</p>}
  </article>
}


function Posts({ shown, everything, labels, media, oldest }) {
  const sorted = oldest ? [...shown].reverse() : shown
  const lead = siteConfig.posts?.lead && !oldest && !media && !labels.length ? sorted.find(({ entry }) => entry.cover && entry.href)?.entry : null
  return <>
    {!shown.length && <p className="feed-empty">{everything.length ? 'No posts match these filters.' : 'No published posts yet.'}</p>}
    {lead && <Lead entry={lead} />}
    <Feed entries={sorted.map(({ entry }) => entry).filter(entry => entry !== lead)} defaultSource={siteConfig.title} />
  </>
}


export default function PublishedFeed() {
  const feed = useFeed()
  const { shown, labels, media, oldest, view, repositories, news, update, toggle } = feed
  const listing = view !== 'activity'

  return <section className="published-feed" aria-label="Published posts">
    <div className="feed-head">
      {VIEWS.length > 1 && <div className="feed-tabs" role="group" aria-label="Show">{VIEWS.map(([key, name]) =>
        <button key={key} type="button" aria-pressed={view === key} onClick={() => update({ view: key === VIEWS[0][0] ? '' : key })}>{name}</button>)}</div>}
      {listing && <>
        <span className="feed-count" role="status">{shown.length} {shown.length === 1 ? 'post' : 'posts'}</span>
        {media && <Held name={KINDS[media] ?? media} drop={() => update({ media: '' })} />}
        {labels.map(l => <Held key={l.key} name={l.term} drop={() => toggle(l)} />)}
        <button type="button" className="feed-order" onClick={() => update({ sort: oldest ? '' : 'oldest' })}
          title={oldest ? 'Show the newest first' : 'Show the oldest first'}>{oldest ? 'Oldest first ↑' : 'Newest first ↓'}</button>
      </>}
    </div>
    {listing ? <Posts {...feed} /> : <GitActivity sites={repositories} news={news} />}
  </section>
}
