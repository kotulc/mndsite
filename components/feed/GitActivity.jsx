/** The Git activity tab of the feed page: each site's repository as a card of the feed, with a bar for each of the last weeks. Opened, it
 *  lists the last commits and the pages that changed. The network's `api/commits` tells of them. */
import { useState } from 'react'
import { FeedCard } from './FeedCard'
import NewsPages from '../NewsPages'
import { SiteMark } from '../SiteIcon'

const WEEKS = 12
const NEWEST = 8
const WEEK = 7 * 86400e3
const BAR = { width: 5, gap: 2, height: 20 }
const day = at => new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' })


export function weeks_of(commits, now = Date.now()) {
  /** How many commits each of the last weeks had, the oldest week first. */
  const counts = Array(WEEKS).fill(0)
  for (const { at } of commits) {
    const ago = Math.floor((now - Date.parse(at)) / WEEK)
    if (ago >= 0 && ago < WEEKS) counts[WEEKS - 1 - ago] += 1
  }
  return counts
}


function Weeks({ counts }) {
  const most = Math.max(...counts, 1)
  return <svg className="feed-weeks" width={WEEKS * (BAR.width + BAR.gap)} height={BAR.height} aria-hidden="true">
    {counts.map((count, i) => {
      const height = count ? Math.max(3, count / most * BAR.height) : 1
      return <rect key={i} x={i * (BAR.width + BAR.gap)} y={BAR.height - height} width={BAR.width} height={height} className={count ? undefined : 'none'} />
    })}
  </svg>
}


function Repository({ site: { title, url, icon, own, repo, commits }, changed, open, toggle }) {
  const counts = weeks_of(commits)
  const count = counts.reduce((a, b) => a + b, 0)
  return <FeedCard title={title} name={<><SiteMark own={own} icon={icon} name={title} />{title}</>} open={open} toggle={toggle} badge={<Weeks counts={counts} />}
    meta={<><span>{count} commit{count === 1 ? '' : 's'} in {WEEKS} weeks</span><time dateTime={commits[0].at}>{day(commits[0].at)}</time></>} preview={commits[0].title}>
    <ul className="feed-commits">{commits.slice(0, NEWEST).map(c => <li key={c.url}><a href={c.url}>{c.title}</a><time dateTime={c.at}>{day(c.at)}</time></li>)}</ul>
    {changed.length > 0 && <div className="feed-changed"><span>Pages changed</span>{changed.map(news => <NewsPages key={news.id} {...news} />)}</div>}
    <p className="feed-places"><a href={url}>Open the site</a><a href={repo}>Open the repository</a></p>
  </FeedCard>
}


export default function GitActivity({ sites, news }) {
  /** `sites` are those with commits to show, null while they are asked for; `news` what the network tells of each. */
  const [picked, set_picked] = useState()
  if (!sites) return <p className="feed-empty" role="status">Asking the network…</p>
  if (!sites.length) return <p className="feed-empty">No Git activity to show.</p>
  // One alone is open from the start
  const at = picked === undefined && sites.length === 1 ? sites[0].url : picked
  return <div className="mnd-feed">{sites.map(site => <Repository key={site.url} site={site} open={at === site.url}
    toggle={() => set_picked(at === site.url ? null : site.url)} changed={news.filter(({ base, pages }) => base === site.url && pages).slice(0, 2)} />)}</div>
}
