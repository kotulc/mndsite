/** The way to the hub this site belongs to (`hub`), first among the navbar's icons on every page: all of its member sites and what is
 *  new on each. On the hub's own page it is circled. */
import { useRouter } from 'next/router'
import siteConfig from '../site.config'

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''
const bare = path => path.replace(/[?#].*$/, '').replace(/\/+$/, '') || '/'


export default function HubLink() {
  const { hub } = siteConfig
  const { asPath } = useRouter()
  const here = Boolean(hub?.url.startsWith('/')) && bare(BASE + asPath) === bare(hub.url)
  // Maybe another site: a whole address, never one of this site's routes
  return hub && (
    <a className="mnd-tool icon-link site-hub" href={hub.url} aria-label={hub.title} title={hub.title} aria-current={here ? 'page' : undefined}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12.5" r="3" /><circle cx="12" cy="4" r="1.75" /><circle cx="4.5" cy="18.5" r="1.75" /><circle cx="19.5" cy="18.5" r="1.75" />
        <path d="M12 5.75v3.75M9.6 14.4L6 17.4M14.4 14.4L18 17.4" />
      </svg>
    </a>
  )
}
