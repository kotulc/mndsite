/** What is new, in the sidebar: one line for each site of the network, the newest first, by its icon, its name and the day.
 *  A site in no network has its newest posts there instead. */
import Link from 'next/link'
import { useEffect, useState } from 'react'
import Block from './Block'
import { SiteMark } from './SiteIcon'
import { network_news } from './activity.mjs'
import siteConfig from '../site.config'
import siteMeta from '../public/site-meta.json'

const MOST = 5
const POSTS = 3
const bare = url => String(url).replace(/\/+$/, '')
const day = date => new Date(date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' })


export function by_site(news, most = MOST) {
  /** The newest of each site, newest first. */
  const newest = new Map()
  for (const e of news) if (!newest.has(e.base) || newest.get(e.base).date < e.date) newest.set(e.base, e)
  return [...newest.values()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, most)
}


export default function PageActivity({ page }) {
  const [news, setNews] = useState([])
  useEffect(() => {
    if (!siteConfig.network) return undefined
    let live = true
    network_news(siteConfig.network).then(all => live && setNews(all))
    return () => { live = false }
  }, [])

  const posts = (siteMeta.recent_posts || []).filter(post => bare(post.href) !== bare(page.url))
    .map(post => ({ own: true, base: '', site: siteConfig.title, title: post.name, href: post.href, date: post.date || '' }))
  const rows = news.length ? by_site([...news, ...posts]) : posts.slice(0, POSTS)
  if (!rows.length) return null
  return <Block name="Activity"><ul className="mnd-rows side-lines">{rows.map(row => {
    const said = <>
      {news.length > 0 && <SiteMark own={row.own} icon={row.icon} name={row.site} />}
      <span>{news.length > 0 ? row.site : row.title}</span>{row.date && <time className="mnd-count" dateTime={row.date}>{day(row.date)}</time>}
    </>
    return <li key={row.id ?? row.href}>{row.own ? <Link href={row.href} title={row.title}>{said}</Link> : <a href={row.href} title={row.title}>{said}</a>}</li>
  })}</ul></Block>
}
