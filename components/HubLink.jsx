/** The way to the hub this site belongs to (`hub`), first among the navbar's icons on every page: what is new on all of its member
 *  sites. On the hub's own pages it is a filled circle, as large as GitHub's beside it. */
import siteConfig from '../site.config'

const DOTS = <><circle cx="12" cy="12.5" r="3" /><circle cx="12" cy="4" r="1.75" /><circle cx="4.5" cy="18.5" r="1.75" /><circle cx="19.5" cy="18.5" r="1.75" />
  <path d="M12 5.75v3.75M9.6 14.4L6 17.4M14.4 14.4L18 17.4" /></>


export default function HubLink() {
  const { hub } = siteConfig
  if (!hub) return null
  const here = hub.url.startsWith('/') && !process.env.NEXT_PUBLIC_BASE_PATH
  // Maybe another site: a whole address, never one of this site's routes
  return (
    <a className="mnd-tool icon-link site-hub" href={hub.url} aria-label={hub.title} title={hub.title} data-here={here || undefined}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
        {here ? <>
          <mask id="hub-cut"><rect width="24" height="24" fill="#fff" stroke="none" /><g transform="translate(5.04 4.9) scale(.58)" stroke="#000" strokeWidth="2.4" fill="#000">{DOTS}</g></mask>
          <circle cx="12" cy="12" r="12" fill="currentColor" stroke="none" mask="url(#hub-cut)" />
        </> : DOTS}
      </svg>
    </a>
  )
}
