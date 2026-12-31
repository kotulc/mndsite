/** What an illustration shows besides blocks, over them: a picture, several in turn, or two to compare; and where a press leads. */
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Wipe } from 'mndmap/wipe'
import { at_site, calm_query, usePaused } from './shared'
import styles from './landing.module.css'


/** A page of the site in the router's way, another site in the browser's. */
export function Way({ to, ...props }) {
  return /^\/(?!\/)/.test(to) ? <Link href={to} {...props} /> : <a href={to} {...props} />
}


function Turns({ images, every = 3.5, open }) {
  /** Pictures one after another, each wiped in over the one before. */
  const [on, setOn] = useState(0)
  const paused = usePaused()
  useEffect(() => {
    if (paused || images.length < 2 || calm_query().matches) return
    const timer = setInterval(() => { if (!document.hidden) setOn(i => i + 1) }, every * 1000)
    return () => clearInterval(timer)
  }, [paused, images, every])
  const now = on % images.length
  const { open: own, title } = images[now]
  const shown = <>
    {images.map(({ image, title }, i) => (
      <img key={i} src={at_site(image)} alt={title ?? ''} data-turn={i === now ? 'on' : i === (on - 1 + images.length) % images.length && on ? 'was' : undefined} />
    ))}
    {title && <span className={styles.caption}>{title}</span>}
  </>
  const to = own ?? open
  return <>
    {to ? <Way to={to} className={styles.turns} aria-label={title}>{shown}</Way> : <div className={styles.turns}>{shown}</div>}
    {images.length > 1 && <p className={styles.dots}>{images.map((one, i) => (
      <button key={i} type="button" aria-label={`Show ${one.title ?? i + 1}`} aria-current={i === now || undefined} onClick={() => setOn(i)} />
    ))}</p>}
  </>
}


function shown_over(item) {
  const { show, open, alt } = item
  if (show === 'picture') {
    const image = <img src={at_site(item.image)} alt={alt ?? ''} />
    return open ? <Way to={open} aria-label={alt ? undefined : 'Open'}>{image}</Way> : image
  }
  if (show === 'pictures') return <Turns {...item} />
  if (show === 'compare') return <div className={styles.compare}><img src={at_site(item.after)} alt={alt ?? 'Before and after'} /><Wipe before={at_site(item.before)} names={item.names} /></div>
  if (open) return <Way to={open} aria-label={alt ?? 'Open'} />
  return alt ? <span role="img" aria-label={alt} /> : null
}


export default function Overlay({ item, hold }) {
  const shown = shown_over(item)
  return shown && <div ref={hold} className={styles.overlay} data-show={item.show}>{shown}</div>
}
