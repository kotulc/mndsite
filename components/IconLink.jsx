/** A navbar link drawn as an icon, from a `{ title, url, icon }` entry of `display.navbar`: its title is
 *  its tooltip. It is lit on its own page and those under it. */
import Link from 'next/link'
import { useRouter } from 'next/router'
import { is_current } from './NavbarLink'

const ICONS = {
  docs: 'M12 6.5C10 5 7 4.5 3.5 4.5v14c3.5 0 6.500.5 8.500 2 2-1.500 5-2 8.500-2v-14c-3.500 0-6.500.5-8.500 2zM12 6.500v14',
  app: 'M4 4.500h16a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1zM3 9h18',
  home: 'M4 11l8-7 8 7v9h-5.500v-6h-5v6H4z',
}


export default function IconLink({ name, href, icon }) {
  const { asPath } = useRouter()
  return (
    <Link href={href} className="mnd-tool icon-link" aria-label={name} title={name} aria-current={is_current(asPath, href) ? 'page' : undefined}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" aria-hidden="true">
        <path d={ICONS[icon]} />
      </svg>
    </Link>
  )
}
