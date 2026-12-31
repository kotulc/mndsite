/**
 * The pictures and diagrams a site's pages show, for a library of them (`media` in `mnd.json`). A diagram is told by what it
 * is drawn from, a `cards` block's own words, so whoever lists it draws it from the site's cards.
 */
const { BLOCKS } = require('./blocks')

const DRAWN = ['mermaid', 'mndmap']
const FENCED = /^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[`~]*\s*$/gm
const IMAGE = /!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+["'][^)]*)?\)|<img\s[^>]*>/g
const TOLD = ['cards', 'by', 'rows', 'columns', 'inside', 'of']

const attribute = (tag, name) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1] ?? ''


function images_in(text) {
  /** The images written in a page, but those in an example of code. */
  return [...text.replace(FENCED, '').replace(/`[^`\n]*`/g, '').matchAll(IMAGE)]
    .map(([tag, alt, src]) => src ? { title: alt, url: src } : { title: attribute(tag, 'alt'), url: attribute(tag, 'src') })
}


function kinds_of(text, { decks, media }) {
  /** What a page holds besides words, for the Pages listing's filters: `decks` and `media` are those found in it. */
  const fences = [...text.matchAll(FENCED)].map(([block]) => /^[`~]+\s*(\S*)/.exec(block)[1].toLowerCase())
  const plain = text.replace(FENCED, '').replace(/`[^`\n]*`/g, '')
  const has = {
    presentation: decks.length > 0,
    diagram: media.some(item => item.block) || fences.some(name => DRAWN.includes(name)),
    image: media.some(item => item.url),
    video: fences.includes('video') || /<video[\s>]|<iframe[^>]*(youtube|vimeo)/.test(plain),
    audio: /<audio[\s>]/.test(plain),
    code: fences.some(name => name && !DRAWN.includes(name) && !Object.hasOwn(BLOCKS, name)),
  }
  return Object.keys(has).filter(kind => has[kind])
}


function media_of(shown, order) {
  /** Each picture once, by the first page showing it, and each diagram; in the order of the pages. `shown` lists `{ page, title, text, url }`
   *  for a picture and `{ page, title, text, block }` for a diagram. */
  const at = new Map(order.map((page, i) => [page.url, i]))
  const seen = new Set()
  return [...shown].sort((a, b) => at.get(a.page.url) - at.get(b.page.url)).flatMap(({ page, title, text, url, block }) => {
    const shows = block && { layout: block.show, ...Object.fromEntries(TOLD.filter(k => block[k] != null).map(k => [k, block[k]])) }
    const key = url ?? JSON.stringify(shows)
    if (seen.has(key) || url !== undefined && !/^(\/(?!\/)|https?:\/\/)/.test(url)) return []
    seen.add(key)
    return [{ kind: block ? 'diagram' : 'image', title: String(title || page.name), ...(text && { text: String(text) }), ...(block ? { shows } : { url }), page: page.url, on: page.name }]
  })
}


module.exports = { images_in, kinds_of, media_of }
