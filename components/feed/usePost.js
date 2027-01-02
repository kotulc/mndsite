/** What a post says, for reading it in the list: this site's own come with their words, another site's are read from its `feed.json`
 *  when one is opened, once a visit. */
import { useEffect, useState } from 'react'

const path = url => new URL(url).pathname.replace(/\/+$/, '')
const feeds = new Map()


function posts_of(base) {
  /** A site's posts by their paths; none when its feed is out of reach. */
  if (!feeds.has(base)) feeds.set(base, fetch(new URL('feed.json', base)).then(answer => answer.ok ? answer.json() : null)
    .then(feed => new Map((Array.isArray(feed?.items) ? feed.items : []).filter(item => typeof item?.content_text === 'string').map(item => [path(item.url), item.content_text])))
    .catch(() => new Map()))
  return feeds.get(base)
}


export default function usePost({ base, href, body }, open) {
  const [read, set_read] = useState()
  useEffect(() => {
    if (!open || !base) return undefined
    let live = true
    posts_of(base).then(posts => { if (live) set_read(posts.get(path(href))) })
    return () => { live = false }
  }, [open, base, href])
  // What MDX brings in is nothing to read
  return (read ?? body ?? '').replace(/^(import|export) .*$/gm, '')
}


export function place_of(url, { base }) {
  /** An address in a post's words, from where the post is; none for one beside its file, which only its site can place. */
  if (/^(https?:|mailto:|#)/i.test(url)) return url.startsWith('#') ? '' : url
  if (!url.startsWith('/') || url.startsWith('//')) return ''
  return base ? new URL(url.slice(1), base).href : `${process.env.NEXT_PUBLIC_BASE_PATH || ''}${url}`
}
