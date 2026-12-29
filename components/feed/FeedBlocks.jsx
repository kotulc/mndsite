/** The feed page's own blocks in the sidebar: where to subscribe, what kinds of entry to show, and the tags. */
import Block from '../Block'
import { rss_url } from '../FeedLink'
import LabelRow, { has_labels } from '../LabelRow'
import { MEDIA_NAMES } from './Feed'
import useFeed from './useFeed'


export default function FeedBlocks() {
  const { posts, shown, labels, media, updates, has_updates, update, toggle } = useFeed()
  const kinds = [...new Set([...posts.map(post => post.media), media])].filter(Boolean).sort()
  const count = kind => posts.filter(post => post.media === kind).length
  const pick = (kind, name, n) => <li key={kind}>
    <button type="button" aria-pressed={media === kind} onClick={() => update({ media: kind })}><span>{name}</span><span className="mnd-count">{n}</span></button>
  </li>

  return <>
    {rss_url && <Block name="Subscribe"><ul className="mnd-rows">
      <li><a href={rss_url} type="application/rss+xml"><span>Subscribe via RSS<small>New posts, in any feed reader</small></span></a></li>
    </ul></Block>}
    {(kinds.length > 1 || has_updates) && <Block name="Show"><ul className="mnd-rows">
      {kinds.length > 1 && [pick('', 'Everything', posts.length), ...kinds.map(kind => pick(kind, MEDIA_NAMES[kind] ?? kind, count(kind)))]}
      {has_updates && <li>
        <button type="button" role="switch" aria-checked={updates} onClick={() => update({ updates: updates ? 'off' : '' })}>
          <span>Site updates<small>New and changed pages on other sites</small></span><span className="mnd-switch" aria-hidden="true" />
        </button>
      </li>}
    </ul></Block>}
    {has_labels(posts, labels) && <Block name="Tags" count={labels.length || undefined}>
      <LabelRow rows={posts} shown={shown} labels={labels} toggle={toggle} />
    </Block>}
  </>
}
