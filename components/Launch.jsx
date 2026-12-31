/** The way into an app (an `app` block): a large picture of it, and under it what it opens. */
import Link from 'next/link'

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''
const OUTSIDE = /^https?:/i


export default function Launch({ items }) {
  return items.map(({ open, title, image }) => {
    // An app on another site is another site: a plain link, in the same tab
    const Way = OUTSIDE.test(open) ? 'a' : Link
    return (
      <Way key={open} href={open} className="site-launch" aria-label={`Open ${title}`}>
        {image && <img src={OUTSIDE.test(image) ? image : BASE + image} alt="" />}
        <span><b>Open {title}</b><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></span>
      </Way>
    )
  })
}
