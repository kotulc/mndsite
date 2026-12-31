/** Next.js custom App wrapper — imports global styles and any providers. */
import 'mndmap/theme.css'
import 'nextra-theme-docs/style.css'
import 'katex/dist/katex.min.css'
import '../styles/global.css'
import '../styles/frame.css'
import '../components/feed/feed.css'
import '../site-styles/_all.css'
import Head from 'next/head'
import { ThemeProvider, useTheme } from 'next-themes'
import { SiteSearchProvider } from '../components/SiteSearch'
import siteConfig from '../site.config'
import { DEFAULT_THEME, THEME_MODES } from '../scripts/theme'

const defaultTheme = siteConfig.theme.default ?? DEFAULT_THEME
const THEME_COLORS = { light: '#fff', dark: '#111', neo: '#080d0a', modern: '#131e28' }

function ThemeColor() {
  const { resolvedTheme } = useTheme()
  const mode = THEME_MODES.includes(resolvedTheme) ? resolvedTheme : defaultTheme
  return <Head><meta name="theme-color" content={siteConfig.theme.tokens?.[mode]?.ground ?? THEME_COLORS[mode]} /></Head>
}


export default function App({ Component, pageProps }) {
  return (
    <>
      {siteConfig.rss && (
        <Head>
          <link rel="alternate" type="application/rss+xml" title={siteConfig.title}
            href={new URL('rss.xml', siteConfig.rss.site_url).href} />
          <link rel="alternate" type="application/feed+json" title={siteConfig.title}
            href={new URL('feed.json', siteConfig.rss.site_url).href} />
        </Head>
      )}
      <ThemeProvider attribute="data-theme" themes={THEME_MODES} defaultTheme={defaultTheme}
        enableSystem={false} enableColorScheme={false} disableTransitionOnChange>
        <SiteSearchProvider>
          <Component {...pageProps} />
        </SiteSearchProvider>
        <ThemeColor />
      </ThemeProvider>
    </>
  )
}
