/**
 * A text link in the navbar, from a `{ title, url }` entry of `display.navbar`. It is current on
 * its own page and on every page under it.
 */
import Link from 'next/link'
import { useRouter } from 'next/router'


export default function NavbarLink({ name, href }) {
  const { asPath } = useRouter()
  const outside = /^https?:/i.test(href)
  const root = href.replace(/[?#].*$/, '').replace(/\/+$/, '')
  const here = asPath.replace(/[?#].*$/, '').replace(/\/+$/, '')
  const current = !outside && (here === root || (root !== '' && here.startsWith(root + '/')))

  return (
    <Link href={href} className="navbar-link" aria-current={current ? 'page' : undefined}
      {...(outside && { target: '_blank', rel: 'noopener noreferrer' })}>{name}</Link>
  )
}
