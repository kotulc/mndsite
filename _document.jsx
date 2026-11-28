import { Head, Html, Main, NextScript } from 'next/document'
import siteConfig from '../site.config'

// next-themes sets data-theme before the first paint. Nextra's dark styles use a class.
const darkClass = `(() => {
  const root = document.documentElement;
  const sync = () => root.classList.toggle('dark', ['dark', 'neo', 'modern'].includes(root.dataset.theme));
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  sync();
})();`

export default function Document() {
  const icon = siteConfig.icon
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || ''
  return (
    <Html suppressHydrationWarning data-chrome-navbar={siteConfig.theme.navbar || undefined}
      data-chrome-footer={siteConfig.theme.footer || undefined}>
      <Head>
        <script dangerouslySetInnerHTML={{ __html: darkClass }} />
        {icon && <link rel="icon" href={basePath + icon} />}
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  )
}
