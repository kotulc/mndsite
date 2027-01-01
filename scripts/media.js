/**
 * The pictures and diagrams a site's pages show, for a library of them (`media` in `mnd.json`). A diagram is told by what it
 * is drawn from, a `cards` block's own words, so whoever lists it draws it from the site's cards.
 */
const { BLOCKS } = require('./blocks')

const DRAWN = ['mermaid', 'mndmap']
const FENCED = /^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[`~]*\s*$/gm
const IMAGE = /!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+["'][^)]*)?\)|<img\s[^>]*>/g
const TOLD = ['cards', 'by', 'rows', 'columns', 'inside', 'of']

const PLAYED = /<(video|audio|source)\s[^>]*>/g

const attribute = (tag, name) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1] ?? ''


function images_in(text) {
  /** The images written in a page, but those in an example of code. */
  return [...text.replace(FENCED, '').replace(/`[^`\n]*`/g, '').matchAll(IMAGE)]
    .map(([tag, alt, src]) => src ? { title: alt, url: src } : { title: attribute(tag, 'alt'), url: attribute(tag, 'src') })
}


function played_in(text) {
  /** The video and audio written in a page as tags; its `video` blocks are read with the other blocks. */
  let inside = 'video'
  const tags = [...text.replace(FENCED, '').replace(/`[^`\n]*`/g, '').matchAll(PLAYED)].map(([tag, name]) => {
    if (name !== 'source') inside = name
    return { kind: inside, title: attribute(tag, 'title') || attribute(tag, 'aria-label'), url: attribute(tag, 'src') }
  })
  return tags.filter(item => item.url)
}


function kinds_of(text, { decks, media }) {
  /** What a page holds besides words, for the Pages listing's filters: `decks` and `media` are those found in it. */
  const fences = [...text.matchAll(FENCED)].map(([block]) => /^[`~]+\s*(\S*)/.exec(block)[1].toLowerCase())
  const plain = text.replace(FENCED, '').replace(/`[^`\n]*`/g, '')
  const has = {
    presentation: decks.length > 0,
    diagram: media.some(item => item.block) || fences.some(name => DRAWN.includes(name)),
    image: media.some(item => item.url && !item.kind),
    video: fences.includes('video') || /<video[\s>]|<iframe[^>]*(youtube|vimeo)/.test(plain),
    audio: /<audio[\s>]/.test(plain),
    code: fences.some(name => name && !DRAWN.includes(name) && !Object.hasOwn(BLOCKS, name)),
  }
  return Object.keys(has).filter(kind => has[kind])
}


function media_of(shown, order) {
  /** Each medium once, by the first page showing it, with the other pages that do (`also`), and each diagram; in the order of the pages.
   *  `shown` lists `{ page, title, text, url }` for a picture, with a `kind` for video and audio, and `{ page, title, text, block }` for a diagram. */
  const at = new Map(order.map((page, i) => [page.url, i]))
  const seen = new Map()
  return [...shown].sort((a, b) => at.get(a.page.url) - at.get(b.page.url)).flatMap(({ page, title, text, url, block, kind }) => {
    const shows = block && { layout: block.show, ...Object.fromEntries(TOLD.filter(k => block[k] != null).map(k => [k, block[k]])) }
    const key = url ?? JSON.stringify(shows)
    if (url !== undefined && !/^(\/(?!\/)|https?:\/\/)/.test(url)) return []
    const had = seen.get(key)
    if (had) {
      if (had.page !== page.url && !had.also?.includes(page.url)) (had.also ??= []).push(page.url)
      return []
    }
    const item = { kind: block ? 'diagram' : kind ?? 'image', title: String(title || page.name), ...(text && { text: String(text) }), ...(block ? { shows } : { url }), page: page.url, on: page.name }
    seen.set(key, item)
    return [item]
  })
}


module.exports = { images_in, kinds_of, media_of, played_in }
