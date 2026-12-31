/** Videos (a `video` block, or a video's address alone on a line): a picture with a play button, and the player only once it is
 *  pressed, so that a page asks nothing of YouTube or Vimeo but its picture. A file of the site's own plays in the page. */
import { useState } from 'react'

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''
const at = url => /^\/(?!\/)/.test(url) ? BASE + url : url


export function player_of(url) {
  /** Where a video plays, its usual picture and whose it is; null for one that is a file. */
  const { hostname, pathname, searchParams } = new URL(url, 'https://site.invalid')
  const host = hostname.replace(/^(www|m|player)\./, '')
  const steps = pathname.split('/').filter(Boolean)
  const from = Number.parseInt(searchParams.get('t') ?? searchParams.get('start') ?? '', 10)
  if (host === 'youtube.com' || host === 'youtu.be') {
    const id = searchParams.get('v') ?? steps.at(-1)
    return { src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0${from ? `&start=${from}` : ''}`, image: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, on: 'YouTube' }
  }
  if (host === 'vimeo.com') return { src: `https://player.vimeo.com/video/${steps.find(step => /^\d+$/.test(step))}?autoplay=1&dnt=1${from ? `#t=${from}s` : ''}`, on: 'Vimeo' }
  return null
}


function One({ url, title, image }) {
  const [on, setOn] = useState(false)
  const player = player_of(url)
  const name = title || 'Video'
  const picture = image ? at(image) : player?.image
  if (!player) return <video className="site-video" data-media="video" data-title={name} controls preload="metadata" poster={picture} src={at(url)} />
  return (
    <div className="site-video" data-media="video" data-title={name}>
      {on ? <iframe src={player.src} title={name} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        : <button type="button" onClick={() => setOn(true)} aria-label={`Play ${name}, on ${player.on}`}>
          {picture && <img src={picture} alt="" loading="lazy" />}
          <span className="site-video-told"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>{title && <b>{title}</b>}<small>{player.on}</small></span>
        </button>}
    </div>
  )
}


export default function Video({ items }) {
  return items.map((item, i) => <One key={i} {...item} />)
}
