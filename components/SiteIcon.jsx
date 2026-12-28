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
