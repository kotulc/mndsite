/** What is new round a page, in the sidebar: news of the site it is about, from the network's index when the site is in one,
 *  and the newest posts. */
import Link from 'next/link'
import { useEffect, useState } from 'react'
import Block from './Block'
import { network_news } from './activity.mjs'
import siteConfig from '../site.config'
import siteMeta from '../public/site-meta.json'

const MOST = 4
const bare = url => String(url).replace(/\/+$/, '')
const same = (a, b) => String(a ?? '').toLowerCase() === String(b ?? '').toLowerCase()


export function news_about(all, page) {
  /** News of the site a page is named after, or, where it is named after none, of those it links to. */
  const named = all.filter(e => same(e.site, page.name) || same(e.site, page.slug))
  if (named.length) return named
  return all.filter(e => e.base && (page.links || []).some(href => bare(href).startsWith(bare(e.base))))
}


export default function PageActivity({ page }) {
  const [found, setFound] = useState([])
  useEffect(() => {
    if (!siteConfig.network) return undefined
    let live = true
    network_news(siteConfig.network).then(all => live && setFound(news_about(all, page).slice(0, MOST)))
    return () => { live = false }
  }, [page])

  const posts = (siteMeta.recent_posts || []).filter(post => bare(post.href) !== bare(page.url))
    .map(post => ({ title: post.name, href: post.href, date: post.date, own: true }))
  const rows = [...found, ...posts].slice(0, found.length ? MOST : 3)
  if (!rows.length) return null
  return <Block name="Activity"><ul className="mnd-rows">{rows.map(row => {
    const said = <span>{row.title}<small>{[row.own ? 'Post' : row.site, row.date].filter(Boolean).join(' · ')}</small></span>
    return <li key={row.id ?? row.href}>{row.own ? <Link href={row.href}>{said}</Link> : <a href={row.href}>{said}</a>}</li>
  })}</ul></Block>
}
