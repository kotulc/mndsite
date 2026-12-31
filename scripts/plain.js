/**
 * Ordinary Markdown, as it is written for GitHub, Jekyll or an export from WordPress, made ready for MDX:
 * pictures and files beside a page are published with it, links between Markdown files go to their pages, a
 * video's address on a line of its own plays, and HTML that MDX would refuse is written as it wants it.
 */
const fs = require('fs')
const path = require('path')
const { copy_picture } = require('./picture')

const PAGE = /\.(mdx?|ipynb)$/i
const PICTURE = /\.(png|jpe?g|gif|webp|avif|svg|bmp|ico)$/i
const FILE = /\.(pdf|zip|csv|tsv|json|ya?ml|xlsx?|docx?|pptx?|txt|mp[34]|m4[av]|webm|ogg|wav)$/i
// Fenced blocks and code spans are shown as they are written; odd parts of a split are code
const CODE = /(^ {0,3}(?:`{3,}|~{3,})[^\n]*\n[\s\S]*?^ {0,3}(?:`{3,}|~{3,})[ \t]*$|`[^`\n]+`)/gm
const VIDEO = /^[ \t]*<?(https?:\/\/(?:(?:www\.|m\.)?youtube\.com\/(?:watch|shorts|embed|live)|youtu\.be\/|(?:www\.|player\.)?vimeo\.com\/(?:video\/)?\d)[^\s<>]*)>?[ \t]*$/gm
const MD_IMAGE = /!\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(\s+(?:"[^"]*"|'[^']*'))?\s*\)/g
const MD_LINK = /(?<!!)(\[(?:[^\[\]]|!?\[[^\]]*\](?:\([^)]*\))?)*\]\(\s*)([^)\s]+)/g
const TAG_SRC = /(<(?:img|source|video|audio)\s[^>]*?\b(?:src|poster)=)(["'])([^"']+)\2/gi
const VOID = 'area|br|col|embed|hr|img|input|source|track|wbr'
const HTML_TAG = new RegExp(`<([a-z][a-z0-9]*)((?:\\s+[a-z][\\w:-]*(?:=(?:"[^"]*"|'[^']*'))?)*)\\s*>`, 'gi')


function outside_code(text, change) {
  return text.split(CODE).map((part, i) => i % 2 ? part : change(part)).join('')
}


function keeper({ content, dir, assets }) {
  /** Finds what a page names beside it (then from the content's root, or the site's) and publishes it: gives a
   *  function from what is written and the page's file to the address it has on the site, or null. */
  const kept = new Map()
  const within = (file, root) => !path.relative(root, file).startsWith('..')

  return function keep(said, page) {
    const [, name, rest] = /^([^?#]*)(.*)$/s.exec(said)
    if (!name || /^([a-z][\w+.-]*:|\/\/|\/_?assets\/|#)/i.test(name)) return said
    let plain = name
    try { plain = decodeURIComponent(name) } catch { /* as it is written */ }
    const places = plain.startsWith('/') ? [content, dir] : [path.dirname(page), content]
    const file = places.map(root => path.resolve(root, plain.replace(/^\/+/, '')))
      .find(at => (within(at, dir) || within(at, content)) && fs.statSync(at, { throwIfNoEntry: false })?.isFile())
    if (!file) return null
    if (PAGE.test(file)) {
      const url = within(file, content) && '/' + path.relative(content, file).split(path.sep).join('/').replace(PAGE, '').replace(/(^|\/)(index|home)$/, '')
      return url ? (url === '/' ? '/' : `${url.replace(/\/$/, '')}/`) + rest : null
    }
    if (!PICTURE.test(file) && !FILE.test(file)) return null
    if (!kept.has(file)) {
      const own = path.join(content, '_assets')
      if (within(file, own)) return `/_assets/${path.relative(own, file).split(path.sep).join('/')}`
      const from = within(file, content) ? content : dir
      const to = path.relative(from, file).split(path.sep).join('/').replace(/[^\w./-]+/g, '-').replace(/\.\w+$/, end => end.toLowerCase())
      const dest = path.join(assets, 'pages', to)
      fs.mkdirSync(path.dirname(dest), { recursive: true })
      copy_picture(file, dest)
      kept.set(file, `/_assets/pages/${to}`)
    }
    return kept.get(file) + rest
  }
}


function plain_markdown(body, page, keep, warn = () => {}) {
  /** A page's body, what it names beside it by its address on the site. It is still Markdown: `mdx_ready` is what MDX needs. */
  return outside_code(body, part => part
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(VIDEO, (_, url) => `\`\`\`video\nurl: ${url.replace(/\\/g, '')}\n\`\`\``)
    .replace(MD_IMAGE, (all, alt, src, title = '') => {
      const at = keep(src, page)
      if (at === null) warn(`no picture at ${src}`)
      return at === null || at === src ? all : `![${alt}](${at}${title})`
    })
    .replace(TAG_SRC, (all, before, quote, src) => {
      const at = keep(src, page)
      return at === null || at === src ? all : `${before}${quote}${at}${quote}`
    })
    .replace(MD_LINK, (all, before, href) => {
      const at = keep(href, page)
      return at === null || at === href ? all : before + at
    }))
}


const quoted = text => JSON.stringify(String(text))

function styled(text) {
  /** A style as HTML writes it, as React takes it. */
  const rules = text.split(';').map(rule => rule.split(/:(.*)/s)).filter(([name, value]) => name.trim() && value?.trim())
  return `{{${rules.map(([name, value]) => `${quoted(name.trim().replace(/^-ms-/, 'ms-').replace(/-([a-z])/g, (_, c) => c.toUpperCase()))}: ${quoted(value.trim())}`).join(', ')}}}`
}


// Pictures with nothing else in their paragraph
const ROW = /(?<=^|\n\n)(?:!\[[^\]]*\]\([^)\s]+(?:\s+"[^"]*")?\)[ \t]*\n?){2,}(?=\n|$)/g
const CAPTIONED = /(!\[[^\]]*\]\([^)\s]+)\s+"([^"]+)"\)/g

function captioned(all, image, said) {
  return /^(inline|wide|\s)+$/i.test(said) ? all : `<figure className="site-figure">\n\n${image})\n\n<figcaption>{${quoted(said)}}</figcaption>\n\n</figure>\n\n`
}

function mdx_ready(body, { html = true, published = () => true } = {}) {
  /** Markdown as MDX takes it. `html` is false in a page written as MDX, whose tags and braces are its own. */
  return outside_code(body, part => {
    let out = part
      // A picture that is not there is a broken picture, not a broken site
      .replace(MD_IMAGE, (all, alt, src) => published(src) ? all : `<img src=${quoted(src)} alt=${quoted(alt)} />`)
      // What is said in quotes is the picture's caption, on a line of its own or in a row of pictures
      .replace(ROW, row => /"\)/.test(row) ? `<div className="site-pictures">\n\n${row.replace(CAPTIONED, captioned).replace(/\)[ \t]*\n?(?=!\[)/g, ')\n\n')}\n\n</div>\n` : row)
      .replace(/^!\[[^\]]*\]\([^)\s]+\s+"[^"]+"\)[ \t]*$/gm, line => line.replace(CAPTIONED, captioned))
      .replace(/<(https?:\/\/[^\s<>]+)>/g, (_, url) => `[${url}](${url})`)
      .replace(/<([\w.+-]+@[\w-]+\.[\w.-]+)>/g, (_, to) => `[${to}](mailto:${to})`)
    if (!html) return out
    out = out.replace(/(?<!\\)<(?![a-z/!>$_])/gi, '&lt;').replace(/^[ \t]*\{:[^}\n]*\}[ \t]*$|\{:[^}\n]*\}/gm, '')
      .replace(new RegExp(`</(?:${VOID})>`, 'gi'), '')
    return out.replace(HTML_TAG, (_, tag, told) => {
      const attributes = told.replace(/\sclass=/gi, ' className=').replace(/\sstyle=(["'])(.*?)\1/gi, (_, _q, style) => ` style=${styled(style)}`)
      return `<${tag}${attributes}${new RegExp(`^(${VOID})$`, 'i').test(tag) ? ' /' : ''}>`
    })
  })
}


module.exports = { PAGE, keeper, mdx_ready, outside_code, plain_markdown }
