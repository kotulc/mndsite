/**
 * What a site says of itself (`mnd.json`): its name, its line, the index it belongs to, its app, its
 * system cards, the charts it holds and what its pages show. An index reads it (docs/advanced/specifications/network.md); naming the index here is
 * the site's agreement to be in it.
 */
const fs   = require('fs')
const path = require('path')
const yaml = require('js-yaml')
const { media_of } = require('./media')


function deck_title(file) {
  /** A deck's own title: its frontmatter's or `title:`, else a page's first heading. */
  if (!file || !fs.existsSync(file)) return ''
  const text = fs.readFileSync(file, 'utf8').replace(/\r\n?/g, '\n')
  const front = file.endsWith('.md') ? /^---\n([\s\S]*?)\n---/.exec(text)?.[1] ?? '' : text
  try {
    const title = yaml.load(front)?.title
    if (typeof title === 'string') return title
  } catch { /* the deck's player tells what is wrong with it */ }
  return file.endsWith('.md') ? /^#\s+(.+)$/m.exec(text)?.[1].trim() ?? '' : ''
}


function deck_file(url, config) {
  /** The file behind a deck's address: under the content's `_assets/`, or the site's `assets` folder. */
  const [, folder, rest] = /^\/(_assets|assets)\/(.+)$/.exec(url) || []
  if (!folder) return ''
  const root = folder === 'assets' ? config.assets : path.join(config.content, '_assets')
  return root ? path.join(root, rest) : ''
}


function charts_of(shown, config) {
  /** Each deck once, by the first page showing it: `shown` lists `{ page, deck, title, text }`. */
  const charts = new Map()
  for (const { page, deck, title, text } of shown) {
    if (!/^\/(?!\/)/.test(deck) || charts.has(deck)) continue
    charts.set(deck, { title: title || deck_title(deck_file(deck, config)) || page.name, ...(text && { text }), url: deck, page: page.url })
  }
  return [...charts.values()]
}


function identity(config, { app, shown, media, order, system }) {
  return {
    version: 1,
    title: config.title,
    ...(config.description && { description: config.description }),
    ...(config.icon && { icon: config.icon }),
    ...(config.repo_url && { repo: config.repo_url }),
    // A site served by an index is on its list already
    ...(config.network && config.network !== '/' && { network: config.network }),
    ...(app && { app: `${app.replace(/\/*$/, '')}/` }),
    // Its system cards, for the index to read whole
    ...(system && { system: '/system.json' }),
    charts: charts_of(shown, config),
    media: media_of(media, order),
  }
}


module.exports = { identity }
