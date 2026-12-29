/** The Feed: the selected posts and, with `feed.network`, what is new on the network's other sites among them. What narrows
 *  it is in the sidebar (`FeedBlocks`); over the list are its size, what holds it narrow, and its order. */
import Feed, { MEDIA_NAMES } from './Feed'
import useFeed from './useFeed'
import siteConfig from '../../site.config'


export default function PublishedFeed() {
  const { posts, shown, labels, media, oldest, update, toggle } = useFeed()
  const sorted = oldest ? [...shown].reverse() : shown
  const one = shown.length === 1
  const noun = posts.some(({ entry }) => entry.update) ? (one ? 'entry' : 'entries') : one ? 'post' : 'posts'

  return <section className="published-feed" aria-label="Published posts">
    <div className="feed-head">
      <span className="feed-count" role="status">{shown.length} {noun}</span>
      {media && <Held name={MEDIA_NAMES[media] ?? media} drop={() => update({ media: '' })} />}
      {labels.map(l => <Held key={l.key} name={l.term} drop={() => toggle(l)} />)}
      <button type="button" className="feed-order" onClick={() => update({ sort: oldest ? '' : 'oldest' })}
        title={oldest ? 'Show the newest first' : 'Show the oldest first'}>{oldest ? 'Oldest first ↑' : 'Newest first ↓'}</button>
    </div>
    {!shown.length && <p className="feed-empty">{posts.length ? 'No posts match these filters.' : 'No published posts yet.'}</p>}
    <Feed entries={sorted.map(({ entry }) => entry)} defaultSource={siteConfig.title} linkCards />
  </section>
}

function Held({ name, drop }) {
  return <button type="button" className="mnd-chip chip" aria-label={`Stop filtering by ${name}`} onClick={drop}>{name}<span aria-hidden="true">×</span></button>
}
