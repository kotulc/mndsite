/** Pages or projects as a wall of pictures (a `grid` block): all in view at once, each a picture and its name that lead to it. */
import Link from 'next/link'
import { page_items } from './Stage'

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''
const at = url => /^\/(?!\/)/.test(url) ? BASE + url : url


export default function Grid({ items, pages }) {
  return (
    <ul className="site-grid">
      {(items ?? page_items(pages)).map(({ title, text, image, open, learn, docs, url }) => {
        const to = open ?? learn ?? docs ?? url
        return (
          <li key={to}><Link href={to}>
            <span className="site-grid-picture">{image && <img src={at(image)} alt="" loading="lazy" />}</span>
            <strong>{title}</strong>
            {text && items && <small>{text}</small>}
          </Link></li>
        )
      })}
    </ul>
  )
}
