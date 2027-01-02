const withNextra = require('nextra')({
  theme: './components/DocsLayout.jsx',
  themeConfig: './theme.config.jsx',
  flexsearch: false,
  latex: true,
  mdxOptions: { rehypePlugins: [require('./scripts/reading-cards'), require('./scripts/page-contents')] },
})

const path = require('path')

// A site's own components, importable from MDX as `@site/Widget`; the page index they may read
// (`@mndsite/meta`: every page's title, url, date and labels, as ingest wrote it; `@mndsite/config`: the resolved
// mndsite.yaml; `@mndsite/scenes`: the landing page's illustrations); React is always mndsite's, so
// a library the site installs shares it
const ALIAS = {
  '@site': path.join(__dirname, 'components', 'custom'),
  '@mndsite/config': path.join(__dirname, 'site.config.js'),
  '@mndsite/scenes': path.join(__dirname, 'components', 'landing', 'Scenes.jsx'),
  '@mndsite/meta': path.join(__dirname, 'public', 'site-meta.json'),
  react: path.dirname(require.resolve('react/package.json')),
  'react-dom': path.dirname(require.resolve('react-dom/package.json')),
}

// mndsite's packages; any other a page imports is the site's own
const MODULES = path.resolve(path.dirname(require.resolve('next/package.json')), '..')


function site_package({ context, request }) {
  /** Is `request` a package the site installed itself (not one of mndsite's)? */
  if (!request || /^[./]|^[a-z]:|^@site\//i.test(request)) return false
  // React stays external, so the server loads mndsite's one copy
  if (/^react(-dom)?(\/|$)/.test(request)) return false
  try {
    return path.relative(MODULES, require.resolve(request, { paths: [context] })).startsWith('..')
  } catch {
    return false
  }
}

const basePath = process.env.NODE_ENV === 'production' ? (process.env.BASE_PATH || '') : ''

// Next stages static exports in .next even when distDir names another destination.
// Keep development chunks separate so a production build can run alongside the server.
const distDir = process.env.NODE_ENV === 'development'
  ? '.next-dev'
  : process.env.MNDSITE_OUTPUT
    ? path.relative(__dirname, process.env.MNDSITE_OUTPUT)
    : 'dist'

module.exports = withNextra({
  output: 'export',
  distDir,
  onDemandEntries: { maxInactiveAge: 5 * 60 * 1000, pagesBufferLength: 12 },
  trailingSlash: true,
  images: { unoptimized: true },
  basePath,
  assetPrefix: basePath,
  webpack: (config, { isServer, webpack }) => {
    Object.assign(config.resolve.alias, ALIAS)
    // What writes a page's slides asks for these only when Node runs it
    if (!isServer) config.plugins.push(new webpack.IgnorePlugin({ resourceRegExp: /^node:(fs|https)$/, contextRegExp: /pptxgenjs/ }))
    // The server leaves packages to Node, where a site's own would load its own React: bundle
    // those, so the alias applies
    if (isServer) config.externals = config.externals.map(external => typeof external !== 'function'
      ? external : (data, callback) => site_package(data) ? callback() : external(data, callback))
    return config
  },
  env: {
    NEXT_PUBLIC_BUILD_TIME: new Date().toISOString(),
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
})
