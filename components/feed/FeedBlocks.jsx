/** The feed page's own blocks in the sidebar, as the Pages listing's: what kinds of entry to show and the tags, then where to subscribe. */
import Block from '../Block'
import Choices from '../Choices'
import CommitActivity from './CommitActivity'
import { rss_url } from '../FeedLink'
import LabelRow, { has_labels } from '../LabelRow'
import useFeed from './useFeed'


export default function FeedBlocks() {
  const { everything, shown, labels, kinds, media, update, toggle } = useFeed()

  return <>
    <Choices name="Filters" of={kinds} held={media} pick={kind => update({ media: kind })} />
    {has_labels(shown, labels) && <Block name="Tags" count={labels.length || undefined}>
      <LabelRow rows={everything} shown={shown} labels={labels} toggle={toggle} />
    </Block>}
    <CommitActivity />
    {rss_url && <Block name="Subscribe"><ul className="mnd-rows">
      <li><a href={rss_url} type="application/rss+xml"><span>Subscribe via RSS<small>New posts, in any feed reader</small></span></a></li>
    </ul></Block>}
  </>
}
