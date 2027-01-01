/** What was worked on in each site's repository, beside the Feed: a bar for each of the last weeks, and the day of the last commit. The
 *  network's `api/commits` tells of it; where there is none, nothing is shown. */
import { useEffect, useState } from 'react'
import Block from '../Block'
import { SiteMark } from '../SiteIcon'
import siteConfig from '../../site.config'

const WEEKS = 12
const WEEK = 7 * 86400e3
const BAR = { width: 4, gap: 1, height: 14 }
const web = value => typeof value === 'string' && /^https?:\/\//i.test(value)
const text = value => typeof value === 'string' ? value : ''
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


export function sites_of(answer) {
  /** The sites told of, each with the commits that can be shown. */
  if (answer?.version !== 1 || !Array.isArray(answer.sites)) return []
  return answer.sites.filter(s => web(s?.url) && web(s.repo) && text(s.title) && Array.isArray(s.commits))
    .map(s => ({ ...s, commits: s.commits.filter(c => text(c?.title) && web(c.url) && !Number.isNaN(Date.parse(c.at))) }))
    .filter(s => s.commits.length)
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


export default function CommitActivity() {
  const [sites, setSites] = useState([])
  useEffect(() => {
    if (!siteConfig.network || !siteConfig.feed?.network) return undefined
    const stop = new AbortController()
    fetch(`${siteConfig.network}api/commits`, { signal: stop.signal })
      .then(answer => answer.ok ? answer.json() : null)
      .then(answer => { if (!stop.signal.aborted) setSites(sites_of(answer)) })
      .catch(() => { /* the feed stands without it */ })
    return () => stop.abort()
  }, [])

  if (!sites.length) return null
  return <Block name="Git activity"><ul className="mnd-rows side-lines feed-commits">{sites.map(({ title, url, icon, commits }) => {
    const [last] = commits
    return <li key={url}><a href={last.url} title={`${last.title}\n${commits.length} commits in ${WEEKS} weeks`}>
      <SiteMark icon={web(icon) ? icon : undefined} name={title} /><span>{title}</span>
      <Weeks counts={weeks_of(commits)} /><time className="mnd-count" dateTime={last.at}>{day(last.at)}</time>
    </a></li>
  })}</ul></Block>
}
