/** The Feed: the selected posts and, with `feed.network`, what is new on the network's other sites among them. What narrows
 *  it is in the sidebar (`FeedBlocks`); over the list are its size, what holds it narrow, and its order. */
import Link from 'next/link'
import Feed from './Feed'
import { FacetChip } from './FeedCard'
import { normalize_tags } from './card-meta.mjs'
import useFeed, { KINDS } from './useFeed'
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


export default function PublishedFeed() {
  const { everything, shown, labels, media, oldest, update, toggle } = useFeed()
  const sorted = oldest ? [...shown].reverse() : shown
  const lead = siteConfig.feed?.lead && !oldest && !media && !labels.length ? sorted.find(({ entry }) => entry.cover && entry.href)?.entry : null
  const one = shown.length === 1
  const noun = shown.some(({ entry }) => entry.update) ? (one ? 'entry' : 'entries') : one ? 'post' : 'posts'

  return <section className="published-feed" aria-label="Published posts">
    <div className="feed-head">
      <span className="feed-count" role="status">{shown.length} {noun}</span>
      {media && <Held name={KINDS[media] ?? media} drop={() => update({ media: '' })} />}
      {labels.map(l => <Held key={l.key} name={l.term} drop={() => toggle(l)} />)}
      <button type="button" className="feed-order" onClick={() => update({ sort: oldest ? '' : 'oldest' })}
        title={oldest ? 'Show the newest first' : 'Show the oldest first'}>{oldest ? 'Oldest first ↑' : 'Newest first ↓'}</button>
    </div>
    {!shown.length && <p className="feed-empty">{everything.length ? 'No posts match these filters.' : 'No published posts yet.'}</p>}
    {lead && <Lead entry={lead} />}
    <Feed entries={sorted.map(({ entry }) => entry).filter(entry => entry !== lead)} defaultSource={siteConfig.title} linkCards />
  </section>
}
