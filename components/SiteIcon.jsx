/**
 * The site icon. A monochrome icon is a mask painted with the surrounding text colour, so it
 * matches the title beside it in every theme, or with the theme's accent (`icon_mono: accent`);
 * a colour icon is shown as it is.
 */
import siteConfig from '../site.config'


export default function SiteIcon({ size, className }) {
  const { icon, icon_mono } = siteConfig
  if (!icon) return null

  const src = (process.env.NEXT_PUBLIC_BASE_PATH || '') + icon
  if (!(icon_mono || icon === '/assets/mnd.svg')) {
    return <img className={className} src={src} width={size} height={size} alt="" />
  }
  const classes = ['site-icon-mask', icon_mono === 'accent' && 'site-icon-accent', className].filter(Boolean).join(' ')
  return <span className={classes} aria-hidden="true"
    style={{ width: size, height: size, '--site-icon': `url("${src}")` }} />
}


export function SiteMark({ own, icon, name, size = 16 }) {
  /** Any site's mark before its name, in the colour of the words: this site's own, another's icon, or its first letter. */
  if (own && siteConfig.icon) return <SiteIcon size={size} />
  return icon ? <span className="site-icon-mask" aria-hidden="true" style={{ width: size, height: size, '--site-icon': `url("${encodeURI(icon)}")` }} />
    : <span className="site-initial" aria-hidden="true">{name.slice(0, 1)}</span>
}
