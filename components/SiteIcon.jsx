import siteConfig from '../site.config'

export default function SiteIcon({ size, className }) {
  const { icon, icon_mono } = siteConfig
  if (!icon) return null

  // Monochrome icons are recolored by CSS to follow the light/dark theme
  const mono = icon_mono || icon === '/assets/mnd.svg'
  const classes = [className, mono && 'site-logo-monochrome'].filter(Boolean).join(' ')
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || ''
  return <img className={classes || undefined} src={basePath + icon} width={size} height={size} alt="" />
}
