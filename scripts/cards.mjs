/**
 * The site as one deck of cards, for the cards view: folders hold their pages and pages hold the
 * cards their headings make, so a reader zooms from the site to a folder, a page and its sections.
 *
 * | Markdown | Card |
 * |---|---|
 * | a folder (its index page, if it has one) | a card holding its pages and folders |
 * | a page | a card whose face is its description, holding its sections |
 * | `##`, `###`, `####` | sections, and sections in them, in reading order |
 * | the first sentence, when a section opens with a paragraph | the card's one-line meaning |
 * | the rest of the section, lists included | its detail, shown when the card is in focus |
 * | a link to a heading in the page, or a section naming another's heading | a related card |
 * | a link to another page | a related card |
 * | a component the page imports from `components/custom/` (`<Since v="0.3" />`) | a placeholder the cards view renders it into |
 *
 * Card ids are the addresses they stand for: a page's url (`/about`), and its url and anchor for a
 * section (`/about#ingest`), the anchors the site gives the same headings.
 *
 * Run by ingest: reads `{ pages, content, title, nav_order }` (pages as site-meta.json has them)
 * on stdin and writes the deck as JSON to stdout.
 */
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import GithubSlugger from 'github-slugger'
import { Marked } from 'marked'

const require = createRequire(import.meta.url)
const { slug_to_title, sort_entries, strip_fm } = require('./ingest')

// Nextra's own highlighter (its dependency, not a second copy), so card code is coloured as the
// pages' is; a Nextra upgrade that changes its API fails here, not silently
const { getHighlighter } = createRequire(require.resolve('nextra'))('shiki')


// Headings deeper than this are detail inside a card, not cards of their own
const DEEPEST = 4

// A paragraph's first sentence and the rest; a number it opens with (`**3. Push`) ends none
const SENTENCE = /^((?:[*_]*\d+\.\s|(?![*_]*\d+\.\s))[\s\S]+?[.!?])\s+(?=[A-Z`*_[(])([\s\S]*)$/

// A heading that states its own anchor: `## Workflow [#flow]`
const ANCHOR = /\s*\[#([^\]]+)\]\s*$/

// Lines of MDX that are code, not text
const CODE = /^(import\s.*\sfrom\s+['"]|export\s+(const|default|function)\b)/

// Mentions shorter than this are too likely to be chance
const SHORTEST = 4

// A consumer component a page imports, by name: `import Since from '@site/Since'` (or by its
// relative path, `'../components/custom/Since'`)
const CUSTOM = /^import\s+(\w+)\s+from\s+['"](?:@site|[^'"]*components\/custom)\/([\w-]+)(?:\.jsx?)?['"]/gm

// A JSX tag: self-closing, opening or closing; its name, its attributes, and each attribute
const JSX = /<(\/?)([A-Z]\w*)((?:\s+\w+(?:=(?:"[^"]*"|'[^']*'|\{[^}]*\}))?)*)\s*(\/?)>/g
const ATTR = /(\w+)(?:=(?:"([^"]*)"|'([^']*)'|\{([^}]*)\}))?/g

// The languages code is highlighted in, in the theme Nextra gives the pages
const LANGS = ['bash', 'css', 'diff', 'html', 'ini', 'javascript', 'json', 'jsx', 'markdown', 'mdx',
  'python', 'toml', 'tsx', 'typescript', 'xml', 'yaml']
const shiki = await getHighlighter({ theme: 'css-variables', langs: LANGS })


function site_deck({ pages, content, title, nav_order }) {
  /** The deck of every published page, in the site's reading order. */
  const cards = {}
  const hrefs = Object.fromEntries(pages.map(page => [page.url, page.url === '/' ? '/' : `${page.url}/`]))
  const reached = []
  const used = new Set()

  const add = (id, title, parent) => {
    cards[id] = { id, title, summary: '', body: '', face: '', depth: 0, parent, kids: [], to: [], hue: 0 }
    if (parent) cards[parent].kids.push(id)
    return cards[id]
  }

  // A page's own deck grafted under its card: its sections first, ahead of a folder's pages
  const graft = (page, own) => {
    const read = page_deck(page, fs.readFileSync(path.join(content, page.source), 'utf8'), hrefs)
    const named = id => id === read.root ? own.id : `${page.url}#${id}`
    const renamed = html => html.replace(/(data-card="|href="#)([^"]+)"/g,
      (all, at, id) => read.cards[id] ? `${at}${named(id)}"` : all)
    const to = card => card.to.map(t => ({ id: named(t.id), label: t.label }))
    const top = read.cards[read.root]
    Object.assign(own, { summary: renamed(top.summary), body: renamed(top.body), head: head(page) })
    own.face = page.desc ? esc(page.desc) : top.face
    own.to.push(...to(top))
    for (const id of read.order.slice(1)) {
      const card = read.cards[id]
      cards[named(id)] = {
        ...card, summary: renamed(card.summary), body: renamed(card.body), id: named(id),
        parent: named(card.parent), kids: card.kids.map(named), to: to(card),
      }
      if (named(card.parent) === own.id) own.kids.push(named(id))
    }
    reached.push(...read.reached.map(r => ({ ...r, node: named(r.node) })))
    read.used.forEach(name => used.add(name))
  }

  // Folders from the root down, each holding its pages and folders in nav order
  const folders = tree(pages)
  const folder = (dir, parent) => {
    const { index, nodes } = folders.get(dir)
    const title = dir === '/' ? 'Pages' : index?.folder_title || index?.name || slug_to_title(path.posix.basename(dir))
    const own = add(dir, title, parent)
    if (index) graft(index, own)
    for (const node of sort_entries(nodes, dir.slice(1), nav_order || {})) {
      if (node.type === 'folder') folder(node.dir, dir)
      else graft(node.page, add(node.page.url, node.page.name, dir))
    }
  }
  folder('/', null)

  // Links between pages: to the section named when it is a card, else the page
  for (const { node, url, hash } of reached) {
    const to = hash && cards[`${url}#${hash}`] ? `${url}#${hash}` : url
    const card = cards[node]
    if (cards[to] && to !== node && !card.to.some(t => t.id === to)) card.to.push({ id: to, label: '' })
  }

  // Reading order, depth and colour from the root down: each top-level folder or page its own hue
  const order = []
  const walk = (id, depth, hue) => {
    Object.assign(cards[id], { depth, hue })
    order.push(id)
    cards[id].kids.forEach((kid, i) => walk(kid, depth + 1, depth === 0 ? i + 1 : hue))
  }
  walk('/', 0, 0)
  return { title, root: '/', cards, order, hrefs, components: [...used] }
}


function tree(pages) {
  /** Each folder's index page and the pages and folders in it, by folder path (`/`, `/features`). */
  const folders = new Map()
  const at = dir => {
    if (!folders.has(dir)) {
      folders.set(dir, { index: null, nodes: [] })
      if (dir !== '/') {
        const up = path.posix.dirname(dir)
        at(up).nodes.push({ slug: path.posix.basename(dir), type: 'folder', dir })
      }
    }
    return folders.get(dir)
  }
  at('/')
  for (const page of pages) {
    if (page.slug === 'index') at(page.url).index = page
    else at(path.posix.dirname(page.url)).nodes.push({ slug: page.slug, type: 'page', page })
  }
  return folders
}


function head(page) {
  /** What a page's header says under its title: its labels, date and reading time. */
  const labels = Object.entries(page.facets || {})
    .flatMap(([key, value]) => [value].flat().filter(Boolean).map(term => ({ key, term: String(term) })))
  const date = /^\d{4}-\d\d-\d\d/.test(page.published || '') ? page.published.slice(0, 10) : undefined
  const minutes = page.metrics?.reading_time
  return { labels, ...(date && { date }), ...(minutes && { minutes }) }
}


function page_deck(page, text, hrefs) {
  /** A page's text as cards, one per heading; its page links read against the site's `hrefs`. */
  const tokens = new Marked().lexer(strip_fm(text.replace(/\r\n?/g, '\n')))
  // Headings are slugged as the site slugs them (every heading, in order), so a card and its
  // heading share an anchor
  const slugger = new GithubSlugger()
  const cards = {}
  const order = []
  const held = new Map()
  const headed = new Set()
  const stack = []
  const reached = []
  const custom = new Map([...text.matchAll(CUSTOM)].map(([, name, file]) => [name, file]))
  const used = new Set()

  // A card under `parent`, holding nothing yet; two headings can't share an anchor
  const add = (id, title, depth, parent) => {
    if (cards[id]) throw new Error(`${page.source}: two headings take the anchor #${id}; give one another [#anchor]`)
    const card = { id, title, summary: '', body: '', face: '', depth, parent: parent?.id ?? null, kids: [], to: [], hue: 0 }
    parent?.kids.push(id)
    cards[id] = card
    order.push(id)
    held.set(id, [])
    return card
  }

  // A heading's card, under the nearest shallower heading's
  const open = (id, title, depth) => {
    while (stack.length && stack.at(-1).depth >= depth) stack.pop()
    const card = add(id, title, depth, stack.at(-1) ?? null)
    headed.add(card.id)
    stack.push(card)
  }

  // Cards from headings; a first `#` is the root, else the page's title is, either under an id no
  // heading's anchor can take (the site deck names the root by the page's url)
  const first = tokens.find(t => t.type === 'heading')
  if (first?.depth !== 1) open('#', page.name, 1)
  for (const t of tokens) {
    const at = stack.at(-1)
    const heading = t.type === 'heading' ? t : null
    const name = heading ? plain(heading.text.replace(ANCHOR, '')) : ''
    const id = heading ? ANCHOR.exec(heading.text)?.[1] ?? slugger.slug(name) : ''
    const root = heading?.depth === 1 && !order.length
    if (heading && heading.depth <= DEEPEST && (heading.depth > 1 || root)) open(root ? '#' : id, name, heading.depth)
    else if (t.type === 'paragraph' && CODE.test(t.raw)) continue
    else if (at) held.get(at.id).push(t)
  }

  // Each card's text as HTML: links to cards become relationships, links to pages are noted
  for (const card of Object.values(cards)) {
    const marked = new Marked({
      renderer: {
        link({ href: ref, tokens: inner }) {
          const label = this.parser.parseInline(inner)
          const anchor = ref.startsWith('#') ? ref.slice(1) : ''
          if (anchor && cards[anchor]) {
            if (anchor !== card.id && !card.to.some(t => t.id === anchor)) {
              card.to.push({ id: anchor, label: plain(label.replace(/<[^>]+>/g, '')) })
            }
            return `<a href="#${anchor}" data-card="${anchor}">${label}</a>`
          }
          const external = /^[a-z][a-z+.-]*:/i.test(ref)
          const [route, hash] = ref.split('#')
          const url = route.replace(/\/$/, '') || '/'
          const known = !external && route.startsWith('/') && hrefs[url] !== undefined
          if (known) reached.push({ node: card.id, url, hash })
          const to = known ? hrefs[url] + (hash ? `#${hash}` : '') : ref
          return `<a href="${to}"${external ? ' rel="noopener"' : ''}>${label}</a>`
        },
        // Content-root assets as the site publishes them
        image({ href: src, text: alt }) {
          const to = src.replace(/^(?:\.\.?\/)+_assets\//, '/_assets/')
          return `<img src="${to}" alt="${alt.replace(/"/g, '&quot;')}">`
        },
        // A consumer component as a placeholder the cards view renders it into; any other JSX
        // tag is dropped, keeping what it holds
        html({ text: markup }) {
          return markup.replace(JSX, (_, close, name, attrs, closed) => {
            const file = custom.get(name)
            if (close || !closed || !file) return ''
            used.add(file)
            return `<span data-mdx="${file}" data-props="${esc(JSON.stringify(props(attrs)))}"></span>`
          })
        },
        code({ text: source, lang }) {
          return highlight(source, (lang ?? '').trim().split(/\s+/)[0].toLowerCase())
        },
      },
    })

    // The meaning is the first sentence, only when the section opens with a paragraph
    const own = held.get(card.id).filter(t => t.type !== 'space')
    const lead = own[0]?.type === 'paragraph' ? own[0].text : ''
    const [, said = lead, rest = ''] = SENTENCE.exec(lead) ?? []
    card.summary = said ? `<p>${marked.parseInline(said)}</p>` : ''
    card.body = (rest ? marked.parse(rest) : '') + marked.parser(lead ? own.slice(1) : own)
    card.face = card.summary.replace(/<[^>]+>/g, '').trim()
  }
  mentions(cards, headed)
  return { root: order[0], cards, order, reached, used }
}


function props(attrs) {
  /** A JSX tag's attributes as props: text as written, `{…}` as JSON when it parses, else left
   *  out; an attribute without a value is true. */
  const out = {}
  for (const [, key, double, single, expression] of attrs.matchAll(ATTR)) {
    if (expression === undefined) out[key] = double ?? single ?? true
    else try { out[key] = JSON.parse(expression) } catch { /* not a literal: left out */ }
  }
  return out
}


function mentions(cards, headed) {
  /** Link each section to the sections whose headings it names, unless one holds the other. */
  const holds = (a, b) => {
    for (let c = cards[b]; c; c = c.parent ? cards[c.parent] : undefined) if (c.id === a) return true
    return false
  }
  for (const id of headed) {
    const card = cards[id]
    for (const other of headed) {
      const title = cards[other].title
      const linked = holds(id, other) || holds(other, id) || card.to.some(t => t.id === other)
      if (title.length < SHORTEST || linked) continue
      const word = new RegExp(`(^|[^\\w])(${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?!\\w)`)
      if (!word.test(`${card.summary} ${card.body}`.replace(/<[^>]+>/g, ' '))) continue
      card.to.push({ id: other, label: '' })
      const summary = mark(card.summary, other, word)
      if (summary !== card.summary) card.summary = summary
      else card.body = mark(card.body, other, word)
    }
  }
}


function mark(html, id, word) {
  /** The first mention outside a tag, link or code in `html`, made a link to card `id`. */
  let done = false
  return html.split(/(<a\b[\s\S]*?<\/a>|<code>[\s\S]*?<\/code>|<[^>]+>)/).map((part, i) => {
    if (done || i % 2) return part
    return part.replace(word, (_, pre, name) => {
      done = true
      return `${pre}<a href="#${id}" data-card="${id}">${name}</a>`
    })
  }).join('')
}


function highlight(source, lang) {
  /** A code block as HTML, its colours and ground left to the styles around it; plain in a
   *  language not highlighted. */
  if (!shiki.getLoadedLanguages().includes(lang)) return `<pre><code>${esc(source)}</code></pre>`
  return shiki.codeToHtml(source, { lang }).replace(/^<pre[^>]*>/, '<pre>')
}


function plain(text) {
  /** Inline markdown reduced to its words, as the site renders them (a word's underscores kept). */
  return text.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/(\*\*|__|\*|~~)(.+?)\1/g, '$2')
    .replace(/`/g, '').trim()
}


function esc(text) {
  /** Text made safe for markup and attributes. */
  return String(text).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`)
}


try {
  process.stdout.write(JSON.stringify(site_deck(JSON.parse(fs.readFileSync(0, 'utf8')))) + '\n')
} catch (error) {
  console.error(error.message)
  process.exit(1)
}
