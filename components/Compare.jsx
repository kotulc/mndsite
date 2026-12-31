/** Two pictures of one thing, before and after (a `compare` block): the older lies over the newer and is wiped away. */
import { Wipe } from 'mndmap/wipe'

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''
const at = url => /^\/(?!\/)/.test(url) ? BASE + url : url


export default function Compare({ items }) {
  return items.map(({ before, after, names, title, text }, i) => (
    <figure key={i} className="site-figure site-compare" data-media="image" data-title={title}>
      <div><img src={at(after)} alt={title || 'Before and after'} /><Wipe before={at(before)} names={names} /></div>
      {(title || text) && <figcaption>{title && <b>{title}</b>}{title && text && ' '}{text}</figcaption>}
    </figure>
  ))
}
