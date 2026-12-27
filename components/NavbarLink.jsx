/**
 * A text link in the navbar, from a `{ title, url }` entry of `display.navbar`. It is current on
 * its own page and on every page under it.
 */
import Link from 'next/link'
import { useRouter } from 'next/router'


const OUTSIDE = /^https?:/i
const bare = path => path.replace(/[?#].*$/, '').replace(/\/+$/, '')


export function is_current(asPath, href) {
  /** Is `href` the page at `asPath`, or one above it? */
  const [here, root] = [bare(asPath), bare(href)]
  return !OUTSIDE.test(href) && (here === root || (root !== '' && here.startsWith(root + '/')))
}


export default function NavbarLink({ name, href, current, stay = false, onClick }) {
  /** `current` decides it for a row of links; `stay` opens an outside link in this tab. */
  const { asPath } = useRouter()
  const outside = OUTSIDE.test(href) && !stay
  current ??= is_current(asPath, href)

  return (
    <Link href={href} className="navbar-link" aria-current={current ? 'page' : undefined} onClick={onClick}
      {...(outside && { target: '_blank', rel: 'noopener noreferrer' })}>{name}</Link>
  )
}
