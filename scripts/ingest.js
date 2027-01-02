/**
 * Content ingestion pipeline.
 * Mirrors a publication-ready Markdown/MDX tree into the Next.js pages/ directory
 * and writes flat page metadata to public/site-meta.json.
 *
 * - Renames .md → .mdx (home.md or index.md at any level → index.mdx)
 * - Skips pages whose status is `draft`; folders left empty are dropped
 * - Preserves frontmatter on output pages; renderer metadata mirrors to site-meta.json
 * - Lays out landing pages written in Markdown (`landing.js`); `_parts/` folders hold their pieces
 * - Copies the content-root _assets/ tree to public/_assets/
 * - Writes who the site is, for an index that reads it, to public/mnd.json
 * - Reads the site's system cards and writes them to public/system.json (`system.js`)
 * - Writes each page's sections, for stacks of pages, to public/stacks.json
 * - Auto-generates _meta.json at each level; sort order: nav_order > alpha
 * - Puts a site's web app in a page of its own (`layout: app`)
 * - Generates missing landing pages and the root landing_page redirect
 *
 * - Reads ordinary Markdown, with the pictures and files beside it (`plain.js`), and notebooks (`notebook.js`)
 *
 * Does not extract keywords, run embeddings or flatten directories.
 *
 * Usage: node scripts/ingest.js [source-dir]   (default: docs/)
 */
const fs = require('fs')
const path = require('path')
const os = require('os')
const { randomUUID } = require('crypto')
const { execFileSync } = require('child_process')
const yaml = require('js-yaml')
const { DEFAULT_CONFIG_PATH, load_config, mirrored, write_site_config } = require('./config')
const meta = require('./meta')
const { first_paragraph, plain_text, section_tree, word_count } = require('./text')
const { BLOCKS, block_markup, decks_in, without_blocks } = require('./blocks')
const { blocks_of, images_in, kinds_of, played_in } = require('./media')
const { identity } = require('./identity')
const { old_addresses } = require('./moved')
const { notebook_markdown } = require('./notebook')
const { copy_picture } = require('./picture')
const { PAGE, keeper, mdx_ready, outside_code, plain_markdown } = require('./plain')
const { DATA, PAGES, READER, prepare_shown, read_site_system } = require('./system')
const { front, outline, system_of_pages } = require('./cards')
const { each_picture } = require('./visuals')
const { PARTS, landing_markup, with_parts, without_settings } = require('./landing')
const { readingDepth, readingMarkup } = require('./reading-cards')
const { feed_entries, write_rss, SUBSCRIPTION_FILES } = require('./rss')


const ROOT = path.join(__dirname, '..')
const MD_LINK = /\]\((?!https?:)([^)\s]+\.mdx?)(?:#[^)]*)?\)/g
const ASSET_IMPORT = /^import\s.*from\s+['"](\S*_assets\/\S+)['"]/gm


function build_targets(root) {
  /** Generated framework targets. `config.root` redirects them (tests use a temp tree). */
  const pub = path.join(root, 'public')
  return {
    root,
    pages:  path.join(root, 'pages'),
    custom: path.join(root, 'components', 'custom'),
    public: pub,
    assets: path.join(pub, '_assets'),
    styles: path.join(root, 'site-styles'),
    meta:   path.join(pub, 'site-meta.json'),
  }
}


let TARGET = build_targets(ROOT)
let _warnings = []
let _numbered = {}   // the order of folders with whole numbers for names (years), which no object keeps
let _shown = { decks: [], media: [], app: '', moved: [] }   // what the site's identity tells of its pages

let _mndmap = null   // draws the cards, for a site that has them
let _drawn = { count: 0 }
let _read = new Map()   // each page's text as `read_page` gives it
let _keep = said => said   // publishes what a page names beside it (`plain.js`)
let _cards = null   // the site's system cards

function source_of(page, src) {
  /** The file a page was read from. */
  return path.join(src, page.source)
}

function set_target_root(root) {
  /** Redirect the generated targets; tests point them at a temp tree. */
  TARGET = build_targets(root || ROOT)
}


function parse_fm(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!match) return {}
  try { return yaml.load(match[1], { schema: yaml.JSON_SCHEMA }) || {} } catch { return {} }
}


function strip_fm(content) {
  return content.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '').replace(/^\s*\n/, '')
}


function fm_block(content) {
  /** The frontmatter block as supplied, kept verbatim on the emitted page. */
  const match = content.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/)
  return match ? match[0].replace(/\n*$/, '\n\n') : ''
}


function set_fm_title(block, title) {
  /** Stamp the resolved title onto the emitted frontmatter. Nextra reads its <title> and
   *  search index from this key, so it must agree with the nav label `fields.title` gave. */
  const line = `title: ${JSON.stringify(title)}`
  if (!block) return `---\n${line}\n---\n\n`
  // Only a top-level key: a nested `title:` (a related entry, say) is always indented.
  if (/^title:/m.test(block)) return block.replace(/^title:.*$/m, line)
  return block.replace(/^---\r?\n/, `---\n${line}\n`)
}


function read_page(file, config) {
  /** A page's file as Markdown, frontmatter first: a landing page with its parts, a notebook written out, and what it names
   *  beside it by its address on the site. Read once a build. */
  if (_read.has(file)) return _read.get(file)
  let raw = fs.readFileSync(file, 'utf8').replace(/\r\n?/g, '\n')
  if (file.endsWith('.ipynb')) raw = notebook_markdown(raw, picture_keeper(file, config))
  const fm = parse_fm(raw)
  raw = homed(with_parts(raw, fm, file), config)
  const front = /^---\n[\s\S]*?\n---(?=\n|$)/.exec(raw)?.[0] ?? ''
  const text = front.replace(/^(\s*(?:- )?(?:cover|image|url|banner):\s*)(["']?)([^\s"']+\.(?:png|jpe?g|gif|webp|avif|svg))\2[ \t]*$/gim, (all, key, _, src) => key + (_keep(src, file) ?? src))
    + plain_markdown(raw.slice(front.length), file, _keep, why => _warnings.push(`${path.basename(file)}: ${why}`))
  _read.set(file, text)
  return text
}


function picture_keeper(file, config) {
  /** Publishes what a notebook's cells drew, in a folder of its name. */
  const at = path.relative(config?.content ?? path.dirname(file), file).replace(/\.ipynb$/, '').split(path.sep).join('/').replace(/^(\.\.\/)+/, '').replace(/[^\w./-]+/g, '-')
  return (name, bytes) => {
    const dest = path.join(TARGET.assets, 'pages', ...at.split('/'), name)
    fs.mkdirSync(path.dirname(dest), { recursive: true })
    fs.writeFileSync(dest, bytes)
    return `/_assets/pages/${at}/${name}`
  }
}


function is_landing(fm) {
  /** Does the page ask for the landing layout: its own components alone, edge to edge? */
  return fm.layout === 'landing'
}


function app_markup(text, fm, title, source, importPath) {
  /** An app page's body: its app, then any words of its own but the title. */
  const app = String(fm.app ?? '')
  if (!/^\/[^/]/.test(app)) throw new Error(`${source}: 'layout: app' needs 'app', the app's address in the site (/assets/app/)`)
  const words = text.trim().replace(/^# .*\n?/, '').trim()
  return [`import AppFrame from ${JSON.stringify(importPath)}`, '',
    `<h1 className="site-unseen">{${JSON.stringify(title)}}</h1>`,
    `<AppFrame src={${JSON.stringify(app)}} title={${JSON.stringify(title)}} />`,
    ...(words ? ['', '<div className="site-app-words site-frame">', '', words, '', '</div>'] : []), ''].join('\n')
}


function check_refs(body, url) {
  /** Collect references the build cannot resolve — upstream owns link and import rewriting.
   *  Internal .md links 404 once exported; _assets/ imports leave the module graph. */
  for (const match of body.matchAll(MD_LINK)) _warnings.push(`${url} → ${match[1]}`)
  for (const match of body.matchAll(ASSET_IMPORT)) _warnings.push(`${url} → import ${match[1]}`)
}


function fallback_title(src_entry, rel, slug, base, site_title) {
  /** Title when frontmatter supplies none: the filename stem, or for a directory landing
   *  page the directory it titles — the site title at the content root. Never the H1. */
  if (slug !== 'index') return slug_to_title(base)
  if (!rel) return site_title || slug_to_title(base)
  return slug_to_title(path.basename(path.dirname(src_entry)))
}


function rewrite_asset_refs(content) {
  /** Rewrite mndmap _assets relative paths to absolute public URLs. */
  let out = content.replace(/\]\(\.\.?\/_assets\//g, '](/_assets/')
  // Title words: `"inline"` puts the SVG itself in the page, so `currentColor` follows the
  // theme (a missing file falls back to an <img>); `"wide"` frames it wider than the text
  const titled = /!\[([^\]]*)\]\(\/_assets\/([^)\s]+\.svg)\s+"((?:inline|wide)(?:\s+(?:inline|wide))?)"\)/gi
  out = out.replace(titled, (match, alt, file, title) => {
    const words = title.toLowerCase().split(/\s+/)
    let fig = `![${alt}](/_assets/${file})`
    const svg = words.includes('inline') && inline_svg(file)
    if (svg) {
      fig = `<span className="inline-svg" role="img" aria-label={${JSON.stringify(alt)}} ` +
        `dangerouslySetInnerHTML={{ __html: ${JSON.stringify(svg)} }} />`
    } else if (words.includes('inline')) {
      _warnings.push(`missing inline SVG → /_assets/${file} (only the content root's _assets/ is copied)`)
    }
    return words.includes('wide') ? `<figure className="figure-wide">\n\n${fig}\n\n</figure>` : fig
  })
  // Nextra's image pipeline rejects SVG markdown images — emit an <img> instead. Raw tags
  // skip the pipeline's base-path handling, so resolve it from the build environment.
  out = out.replace(/!\[([^\]]*)\]\(\/_assets\/([^)]+\.svg)\)/gi,
    '<img src={`${process.env.NEXT_PUBLIC_BASE_PATH || \'\'}/_assets/$2`} alt="$1" />')
  return out
}


function inline_svg(file) {
  /** An `_assets/` SVG's markup from its `<svg` tag on, or null when the file is missing. */
  const source = path.join(TARGET.assets, file)
  if (!fs.existsSync(source)) return null
  const svg = fs.readFileSync(source, 'utf8')
  return svg.slice(svg.search(/<svg[\s>]/i)).trim()
}


function escape_svg_for_mdx(content) {
  /** MDX treats `{` as JSX — escape braces inside inline SVG style blocks. */
  return content.replace(/<svg[\s\S]*?<\/svg>/gi, svg =>
    svg.replace(/\{/g, '&#123;').replace(/\}/g, '&#125;')
  )
}


function is_published(src) {
  /** Is a picture where the page says, as far as its own files tell? */
  const [, file] = /^\/_assets\/([^?#]+)/.exec(src) ?? []
  return file ? fs.existsSync(path.join(TARGET.assets, decodeURIComponent(file))) : /^([a-z]+:|\/)/i.test(src)
}


function prepare_body(raw, html) {
  let body = strip_fm(raw)
  // Escape the page's own SVG first: inlined files are already safe in a string
  body = escape_svg_for_mdx(body)
  // Code fences and spans show references as written
  return outside_code(mdx_ready(outside_code(body, part => part.replace(/\]\(\.\.?\/_assets\//g, '](/_assets/')), { html, published: is_published }), rewrite_asset_refs)
}


function extract_content(mdx) {
  const body = strip_fm(mdx)
  let in_fence = false
  const lines = body.split('\n').filter(line => {
    if (/^```/.test(line)) { in_fence = !in_fence; return true }
    if (in_fence) return true
    if (/^import\s/.test(line)) return false
    if (/^\s*<\/?[A-Z][^\n>]*>\s*$/.test(line)) return false
    return true
  })
  return lines.join('\n').trimStart().replace(/^#\s+.+\r?\n?/, '').trim()
}


function toSearchText(markdown) {
  // A table's row reads as a line: its first cell, then the rest
  const row = line => { const [first, ...rest] = line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(cell => cell.trim()).filter(Boolean); return first && rest.length ? `${first}: ${rest.join(', ')}.` : first ?? '' }
  return plain_text(markdown
    .replace(/^[ \t]*\|[ \t]*:?-{3,}[-:| \t]*$/gm, ' ')
    .replace(/^[ \t]*\|.*\|[ \t]*$/gm, row)
    .replace(/^\s*(?:```|~~~).*$/gm, ' ')
    .replace(/\s*<br\s*\/?>/gi, ', ')
    .replace(/^( {0,3}#{2,6}[ \t]+.*?)\s+\[#[a-z0-9-]+\](?=[ \t]*#*[ \t]*$)/gm, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1'))
}


function slug_to_title(s) {
  return s.replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}


function norm_path(p) {
  return (p || '').replace(/^\/+|\/+$/g, '')
}


function sort_entries(nodes, rel, nav_order = {}) {
  /** Sort directory children: nav_order pins listed slugs first, rest alphabetical. */
  const idx  = nodes.filter(n => n.slug === 'index')
  const rest = nodes.filter(n => n.slug !== 'index')
  const nav_map = Object.fromEntries(
    Object.entries(nav_order).map(([k, v]) => [norm_path(k), v])
  )
  const nav = nav_map[rel]

  if (Array.isArray(nav)) {
    const rank     = Object.fromEntries(nav.map((s, i) => [s, i]))
    const pinned   = rest.filter(n => rank[n.slug] != null).sort((a, b) => rank[a.slug] - rank[b.slug])
    const unpinned = rest.filter(n => rank[n.slug] == null).sort((a, b) => a.slug.localeCompare(b.slug))
    return [...idx, ...pinned, ...unpinned]
  }

  return [...idx, ...rest.sort((a, b) => a.slug.localeCompare(b.slug))]
}


function write_redirect_index(dest_dir, rel, name, url, labeled = false) {
  const import_path = '../'.repeat(rel ? rel.split('/').length + 1 : 1) + 'components/AutoRedirect'
  const props = labeled ? ` label={${JSON.stringify(name)}}` : ''

  fs.writeFileSync(path.join(dest_dir, 'index.mdx'), [
    '---',
    `title: ${JSON.stringify(name)}`,
    'auto_redirect: true',
    '---',
    '',
    `import AutoRedirect from '${import_path}'`,
    '',
    `<AutoRedirect to="${url}"${props} />`,
  ].join('\n') + '\n')
}


function auto_index(dest_dir, sorted, rel) {
  /** Generate a redirect to the first leaf page for directories without an index. */
  if (fs.existsSync(path.join(dest_dir, 'index.mdx'))) return null

  const first = sorted.find(n => n.type === 'page')
    || sorted.find(n => fs.existsSync(path.join(dest_dir, n.slug, 'index.mdx')))
  if (!first) return null

  const url = rel ? `/${rel}/${first.slug}/` : `/${first.slug}/`
  write_redirect_index(dest_dir, rel, first.name, url)
  return first
}


function write_meta(dest_path, entries) {
  const lines = entries.map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`)
  fs.writeFileSync(dest_path, `{\n${lines.join(',\n')}\n}\n`)
}


function copy_dir(src, dest) {
  if (!fs.existsSync(src) || !fs.statSync(src).isDirectory()) return []
  fs.mkdirSync(dest, { recursive: true })
  const copied = []
  for (const f of fs.readdirSync(src)) {
    const sf = path.join(src, f)
    const df = path.join(dest, f)
    if (fs.statSync(sf).isDirectory()) copied.push(...copy_dir(sf, df))
    else { copy_picture(sf, df); copied.push(f) }
  }
  return copied
}


function copy_content_assets(src_dir) {
  /** Copy content-root _assets/ into public/_assets/ (mndmap handoff contract). */
  const asset_src = path.join(src_dir, '_assets')
  if (!fs.existsSync(asset_src) || !fs.statSync(asset_src).isDirectory()) return []
  return copy_dir(asset_src, TARGET.assets)
}


// Where a page's Markdown or a block names an address to go to: what is shown as code is left as it is written
const GOES = /(\]\(|^[ \t]*(?:- )?(?:open|learn|docs|url):[ \t]*["']?)(https?:\/\/[^\s)"']+)/gm

const SHOWN = /^((?:`{3,}|~{3,})[^\n]*\n[\s\S]*?^(?:`{3,}|~{3,})[ \t]*$)/m

function homed(text, config) {
  /** A page's text, its links to a site kept elsewhere too (`mirrors`) leading to the copy served beside this one. */
  if (!config?.mirrors) return text
  return text.split(SHOWN).map(part => {
    // A fence is code, unless it is one of our blocks
    const kind = /^(?:`{3,}|~{3,})[ \t]*(\S*)/.exec(part)?.[1]
    return kind === undefined || Object.hasOwn(BLOCKS, kind) ? part.replace(GOES, (all, before, url) => before + mirrored(url, config.mirrors)) : part
  }).join('')
}


function page_text(file, config) {
  /** What a page says, for search, excerpts and cards: a landing page with its parts, without
   *  its section settings. */
  const raw = read_page(file, config)
  return without_blocks(is_landing(parse_fm(raw)) ? without_settings(raw) : raw)
}


function not_pages(name) {
  /** A folder that holds what pages are made with, and those a tool keeps to itself. */
  return name === '_assets' || name === PARTS || name.startsWith('.') || name === 'node_modules'
}


function claimed(dir, config, rel = '') {
  /** The pages that say they are a system card's own (`card: mndmap`), as `{ card, url }`, wherever they are kept. */
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(dir, entry.name)
    if (not_pages(entry.name)) return []
    if (entry.isDirectory()) return claimed(file, config, `${rel}/${entry.name}`)
    if (!PAGE.test(entry.name)) return []
    const fm = parse_fm(read_page(file, config))
    const slug = entry.name.replace(PAGE, '')
    return fm.card && !is_draft(fm, config) ? [{ card: String(fm.card), url: ['home', 'index'].includes(slug) ? rel || '/' : `${rel}/${slug}` }] : []
  })
}


function launched(config) {
  /** For a page's `app` blocks: what the app is called and its picture, as its own page says, where the block does not. */
  return item => {
    if (!/^\/(?!\/)/.test(item.open)) return
    const file = ['.md', '.mdx', '/index.md', '/index.mdx'].map(end => path.join(config.content, item.open.replace(/^\/+|\/+$/g, '') + end)).find(at => fs.existsSync(at))
    const cover = file && meta.parse_cover(parse_fm(read_page(file, config)))
    if (cover) item.image ??= cover.url
  }
}


function has_title(body) {
  /** Does a page's text hold its first heading? */
  let found = false
  outside_code(body, part => { found ||= /^# \S|^\S.*\n=+[ \t]*$|<h1[\s>]/m.test(part); return part })
  return found
}


function escaped(title) {
  /** A plain title as Markdown. */
  return String(title).replace(/[\\`*_[\]<>{}]/g, '\\$&')
}


function ingest_page(src_entry, dest_dir, rel, slug, base, config) {
  const raw = read_page(src_entry, config)
  const fm  = parse_fm(raw)

  const frontmatter = config.frontmatter || {}
  // A null mapping disables the field, so no frontmatter key names the title at all.
  const key   = 'title' in frontmatter ? frontmatter.title : 'title'
  const title = (key && meta.field_value(fm, key)) || fallback_title(src_entry, rel, slug, base, config.title)

  const dest = path.join(dest_dir, `${slug}.mdx`)
  const source = [rel, path.basename(src_entry)].filter(Boolean).join('/')
  const markdown = !/\.mdx$/i.test(src_entry)
  const written = prepare_body(raw, markdown)
  const parts = [...(rel ? rel.split('/') : []), ...(slug === 'index' ? [] : [slug])]
  const url   = '/' + parts.join('/') || '/'
  const listing = config.posts?.path && url === config.posts.path
  const app = fm.layout === 'app'
  const bare = app || is_landing(fm)
  // Other tools write a page's title in its frontmatter alone. A front page may go without
  const text = markdown && !bare && !listing && url !== '/' && key && meta.field_value(fm, key) && !has_title(written) ? `\n# ${escaped(title)}\n${written}` : written
  const depth = listing || bare ? 0 : readingDepth(fm, config)
  const kept = said => {
    const at = _keep(said, src_entry)
    if (at === null) _warnings.push(`${source}: no picture at ${said}`)
    return at || said
  }
  const component = name => path.relative(dest_dir, path.join(TARGET.custom, '..', name)).split(path.sep).join('/')
  const body = app ? app_markup(text, fm, title, source, component('AppFrame'))
    : is_landing(fm) && (fm.sections || fm.landing) ? landing_markup(text, fm, source, { component, picture: kept }) : text
  const [cards, launch] = [prepare_shown(_cards, _mndmap, _drawn), launched(config)]
  const media = []
  const drawn = block_markup(body, source, component, (kind, item, fail) => {
    if (kind === 'visual') return each_picture(item, kept)
    for (const key of ['image', 'cover', 'before', 'after']) if (typeof item[key] === 'string') item[key] = kept(item[key])
    if (kind === 'compare') media.push(...['before', 'after'].map((key, i) => ({ title: [item.title ?? title, item.names?.[i] ?? key].join(': '), text: item.text, url: item[key] })))
    if (['stage', 'grid'].includes(kind) && item.image) media.push({ title: item.title, text: item.text, url: String(item.image) })
    if (kind === 'video') media.push({ kind, title: item.title, url: String(item.url) })
    if (kind !== 'app') {
      cards(kind, item, fail)
      if (item.drawn) media.push({ title: item.title ?? _cards.system.title, text: item.text, block: item })
      return
    }
    item.title ??= config.title
    launch(item)
    if (item.image) media.push({ title: item.title, url: String(item.image) })
  })
  // Nextra calls a page without its columns `raw`
  const block = bare ? fm_block(raw).replace(/^layout:.*$/m, 'layout: raw') : fm_block(raw)
  fs.writeFileSync(dest, set_fm_title(block, title) + readingMarkup(drawn, depth, fm.reading_cards, component('ReadingArticle')))
  check_refs(body, url)

  const page = meta.build_page({
    slug,
    title,
    url,
    // The page as written: inlined SVGs and image tags are not part of its text
    content: strip_fm(page_text(src_entry, config)),
    source,
    created: fs.statSync(src_entry).mtime.toISOString().slice(0, 10),
    fm,
  }, config)
  if (app) _shown.app ||= url
  const decks = [...decks_in(body, source), ...[...body.matchAll(/<Deck\s[^>]*\bsrc="([^"]+)"/g)].map(found => ({ deck: found[1] }))]
  _shown.decks.push(...decks.map(({ deck, title, text }) => ({ page, deck: String(deck), title: title && String(title), text: text && String(text) })))
  const cover = meta.parse_cover(fm)
  media.push(...images_in(rewrite_asset_refs(strip_fm(raw))), ...played_in(rewrite_asset_refs(strip_fm(raw))), ...(cover && !app ? [{ title, text: page.desc, url: cover.url }] : []),
    ...(page.banner ? [{ title: page.banner.alt || title, url: page.banner.image }] : []))
  _shown.media.push(...media.map(item => ({ page, ...item })))
  const shows = kinds_of(strip_fm(raw), { decks, media })
  if (shows.length) page.shows = shows
  if (depth) page.reading_cards = true
  _shown.moved.push(...old_addresses(fm, url))
  // An index page may label its folder apart from its own title
  if (slug === 'index' && fm.folder_title) page.folder_title = String(fm.folder_title)
  return page
}


function is_draft(fm, config) {
  /** A page is unpublished when its status facet holds `draft`. */
  const keys = config.frontmatter?.facets?.status?.key || ['status']
  return keys.some(key => [fm[key]].flat().some(value => String(value).trim().toLowerCase() === 'draft'))
}


function ingest_dir(src_dir, dest_dir, rel, config) {
  fs.mkdirSync(dest_dir, { recursive: true })
  const nav_nodes = []
  const pages = []

  const entries = fs.readdirSync(src_dir).sort().map(entry => [entry, path.join(src_dir, entry)])
  for (const [entry, src_entry] of entries) {
    const stat = fs.statSync(src_entry)
    if (not_pages(entry)) continue

    if (stat.isDirectory()) {
      const sub_rel = rel ? `${rel}/${entry}` : entry
      const sub_dest = path.join(dest_dir, entry)
      const sub = ingest_dir(src_entry, sub_dest, sub_rel, config)
      if (!sub.pages.length) {
        fs.rmSync(sub_dest, { recursive: true, force: true })
        continue
      }
      pages.push(...sub.pages)
      nav_nodes.push({ slug: entry, name: sub.title, type: 'folder' })
      continue
    }

    if (!PAGE.test(entry)) continue
    const fm = parse_fm(read_page(src_entry, config))
    if (is_draft(fm, config)) continue

    const base = entry.replace(PAGE, '')
    const slug = (base === 'home' || base === 'index') ? 'index' : base
    const page = ingest_page(src_entry, dest_dir, rel, slug, base, config)
    pages.push(page)
    nav_nodes.push({
      slug, name: page.name, type: 'page', url: page.url,
      published: page.published, facets: page.facets, folder_title: page.folder_title,
    })
  }

  const sorted    = sort_entries(nav_nodes, rel, config.nav_order || {})
  const index = sorted.find(n => n.slug === 'index')
  const title = index?.folder_title || index?.name || slug_to_title(path.basename(src_dir))
  let generated_index
  if (!rel && config.landing_page) {
    if (index) throw new Error("mndsite.yaml: 'landing_page' conflicts with an authored homepage (home.md or index.md)")
  } else if (auto_index(dest_dir, sorted, rel)) {
    generated_index = { display: 'hidden' }
  }

  // Generated home and redirect pages stay out of the site tree.
  const closed = (config.nav_closed ?? []).map(norm_path)
  const meta_pairs = sorted.map(node => [node.slug, node.type === 'folder' && closed.includes(rel ? `${rel}/${node.slug}` : node.slug)
    ? { title: node.name, theme: { collapsed: true } } : node.name])
  if (generated_index) meta_pairs.unshift(['index', generated_index])
  write_meta(path.join(dest_dir, '_meta.json'), meta_pairs)
  if (sorted.some(node => /^\d+$/.test(node.slug))) _numbered[`/${rel}`] = meta_pairs.map(([slug]) => slug)

  return { pages, title }
}


function sync_components(components_dir) {
  /** Copy the site's components folder, subfolders and all, into components/custom/; returns
   *  the files copied. */
  const dest = TARGET.custom
  fs.rmSync(dest, { recursive: true, force: true })
  fs.mkdirSync(dest, { recursive: true })

  if (!components_dir || !fs.existsSync(components_dir)) return []

  fs.cpSync(components_dir, dest, { recursive: true })
  return fs.readdirSync(dest, { recursive: true }).filter(f => fs.statSync(path.join(dest, f)).isFile())
}


function sync_assets(assets_dir) {
  const dest = path.join(TARGET.public, 'assets')
  fs.rmSync(dest, { recursive: true, force: true })

  if (!assets_dir || !fs.existsSync(assets_dir)) return []

  fs.cpSync(assets_dir, dest, { recursive: true })
  return fs.readdirSync(dest)
}

function sync_styles(dir) {
  /** The site's own styles, all of a folder, after every other (`_app.jsx`): one sheet that brings in each by name. */
  const dest = TARGET.styles
  fs.mkdirSync(dest, { recursive: true })
  if (dir) fs.cpSync(dir, dest, { recursive: true })
  const sheets = dir ? fs.readdirSync(dir).filter(name => name.endsWith('.css')).sort() : []
  fs.writeFileSync(path.join(dest, '_all.css'), sheets.map(name => `@import './${name}';\n`).join(''))
  return sheets
}

function add_meta_entry(directory, slug, value) {
  const file = path.join(directory, '_meta.json')
  const entries = fs.existsSync(file) ? Object.entries(JSON.parse(fs.readFileSync(file, 'utf8'))) : []
  write_meta(file, [...entries, [slug, value]])
}

function write_posts_page(config, pages) {
  const { posts } = config
  if (!posts?.path) return
  const authored = pages.some(page => page.url === posts.path)

  const parts = posts.path.split('/').filter(Boolean)
  const target = path.join(TARGET.pages, ...parts)
  const index = fs.existsSync(target) && !fs.existsSync(target + '.mdx')
  const landing = index ? path.join(target, 'index.mdx') : target + '.mdx'
  if (!index && !authored) {
    let parent = TARGET.pages
    for (const part of parts.slice(0, -1)) {
      const child = path.join(parent, part)
      if (!fs.existsSync(child)) {
        if (!fs.existsSync(child + '.mdx')) add_meta_entry(parent, part, { display: 'children' })
        fs.mkdirSync(child)
      }
      parent = child
    }
    add_meta_entry(parent, parts.at(-1), { display: 'hidden' })
  }

  const title = posts.network ? 'Feed' : 'Recent Posts'
  if (!authored) fs.writeFileSync(landing, `---\ntitle: "${title}"\npagination: false\n---\n\n# ${title}\n`)
  const root = '../'.repeat(parts.length + Number(index))
  fs.appendFileSync(landing, `\n\nimport PublishedFeed from '${root}components/feed/PublishedFeed'\n\n<PublishedFeed />\n`)
}

// Card data for each feed entry, shared by the post feed and the JSON Feed.
async function post_cards(config, entries) {
  const { card_meta } = await import('../components/feed/card-meta.mjs')
  const cards = entries.map(({ page }) => {
    const raw = read_page(source_of(page, config.content), config)
    const frontmatter = parse_fm(raw)
    const sources = Array.isArray(frontmatter.sources) ? frontmatter.sources.filter(source => typeof source?.url === 'string')
      .map(source => Object.fromEntries(['url', 'kind', 'title', 'publisher', 'description', 'image_url', 'audio_url', 'video_url', 'placement']
        .filter(key => typeof source[key] === 'string').map(key => [key, source[key]]))) : []
    return {
      id: page.url, title: page.name, date: page.published, summary: page.desc || page.excerpt,
      body: without_blocks(strip_fm(raw)).replace(/^\s*#\s+.+\r?\n?/, ''), path: page.source,
      href: page.url, sources, ...card_meta(frontmatter, config.frontmatter?.facets),
    }
  })
  return cards
}

function write_post_feed(config, cards) {
  // Empty without a feed: the sidebar's own feed parts read it in any site
  fs.writeFileSync(path.join(TARGET.public, 'post-feed.json'), JSON.stringify(config.posts?.path ? cards : []) + '\n')
}

function write_browse_page(config) {
  return write_free_page('browse', { toc: config.display.pages }, () => `---\ntitle: Pages\n---\n\nimport Browse from '../components/Browse'\n\n# Pages\n\n<Browse />\n`)
}

function write_free_page(slug, theme, text) {
  /** A page of our own at the top, clear of the site's pages and out of its sidebar. */
  while (fs.existsSync(path.join(TARGET.pages, slug)) || fs.existsSync(path.join(TARGET.pages, slug + '.mdx'))) {
    slug += '-pages'
  }
  fs.writeFileSync(path.join(TARGET.pages, slug + '.mdx'), text())
  add_meta_entry(TARGET.pages, slug, { display: 'hidden', theme: { pagination: false, ...theme } })
  return '/' + slug
}

function write_cards_page(config) {
  /** The page that explores the site as cards, and its address: one of the site's own where `cards.explorer` names it, none where
   *  that is another site's app or there is nothing to explore. */
  const named = _cards?.system.explorer
  if (named) return !/^https?:/.test(named) && `/${named.replace(/^\.?\/|\/$/g, '')}`
  if (!_cards && !config.display.pages) return false
  const at = write_free_page('cards', { toc: false }, () => app_page('Cards', `/${READER}/${_cards ? '' : `?system=../${PAGES}`}`))
  if (_cards) _cards.system.explorer = `${at.slice(1)}/`
  return at
}

function write_systems(config, pages, src) {
  /** The site's cards (`system.json`) and its pages as cards (`pages.json`), which stand in the card that holds the
   *  rest; without system cards they are all there is. A site with `display.pages` off keeps its pages out of it. */
  const listed = config.display.pages
  if (listed) {
    const system = system_of_pages({ title: config.title, description: config.description, pages: pages.map(page =>
      ({ name: page.name, url: page.url, desc: page.desc || page.excerpt, links: page.links, size: page.metrics?.word_count, folder: page.folder_title,
        ...made_of(page, src), away: page.links.filter(link => /^https?:/.test(link)).map(url => ({ url, ...(page.link_names?.[url] && { name: page.link_names[url] }) })) })) })
    fs.writeFileSync(path.join(TARGET.public, PAGES), JSON.stringify(system) + '\n')
    if (_cards && pages.length) {
      const pages_of = { at: PAGES, ...outline(system) }
      const holder = _cards.system.cards.find(c => c.id === front(_cards.system))
      Object.assign(holder ?? _cards.system, { pages: pages_of })
    }
  }
  if (_cards) fs.writeFileSync(path.join(TARGET.public, DATA), JSON.stringify(_cards.system) + '\n')
}

function app_page(title, app) {
  const said = JSON.stringify(title)
  return `---\ntitle: ${said}\nlayout: raw\napp: ${JSON.stringify(app)}\n---\n\nimport AppFrame from '../components/AppFrame'\n\n`
    + `<h1 className="site-unseen">{${said}}</h1>\n<AppFrame src={${JSON.stringify(app)}} title={${said}} />\n`
}

function write_landing_page(config) {
  if (!config.landing_page) return
  const route = path.join(TARGET.pages, ...config.landing_page.slice(1).split('/'))
  const file = [route + '.mdx', path.join(route, 'index.mdx')].find(candidate => fs.existsSync(candidate))
  if (!file) throw new Error(`mndsite.yaml: 'landing_page' points to an unpublished route '${config.landing_page}'`)
  const title = parse_fm(fs.readFileSync(file, 'utf8')).title || slug_to_title(path.basename(route))
  write_redirect_index(TARGET.pages, '', title, config.landing_page + '/', true)
  add_meta_entry(TARGET.pages, 'index', { display: 'hidden', theme: { toc: false, pagination: false } })
}


// Media assets can be large. Compare them a block at a time before notifying Next.
function same_contents(source, dest, size) {
  if (size <= 65536) return fs.readFileSync(source).equals(fs.readFileSync(dest))
  const left = Buffer.allocUnsafe(65536)
  const right = Buffer.allocUnsafe(left.length)
  const src = fs.openSync(source, 'r')
  try {
    const dst = fs.openSync(dest, 'r')
    try {
      for (let offset = 0; offset < size; offset += left.length) {
        const length = Math.min(left.length, size - offset)
        if (fs.readSync(src, left, 0, length, offset) !== length ||
            fs.readSync(dst, right, 0, length, offset) !== length ||
            !left.subarray(0, length).equals(right.subarray(0, length))) return false
      }
      return true
    } finally {
      fs.closeSync(dst)
    }
  } finally {
    fs.closeSync(src)
  }
}

// Publish completed files into the live tree. Unchanged routes retain their mtimes
// so Next's watcher keeps their compiled modules across content edits.
function sync_output(source, dest) {
  const current = fs.lstatSync(dest, { throwIfNoEntry: false })
  const incoming = fs.statSync(source, { throwIfNoEntry: false })
  if (current && (!incoming || current.isDirectory() !== incoming.isDirectory())) {
    fs.rmSync(dest, { recursive: true, force: true })
  }
  if (!incoming) return
  if (incoming.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true })
    const names = new Set(fs.readdirSync(source))
    for (const name of names) sync_output(path.join(source, name), path.join(dest, name))
    for (const name of fs.readdirSync(dest)) {
      if (!names.has(name)) fs.rmSync(path.join(dest, name), { recursive: true, force: true })
    }
    return
  }
  if (current?.isFile() && current.size === incoming.size &&
      same_contents(source, dest, incoming.size)) return
  const temp = dest + '.' + randomUUID() + '.tmp'
  try {
    fs.copyFileSync(source, temp)
    fs.renameSync(temp, dest)
  } finally {
    fs.rmSync(temp, { force: true })
  }
}

async function check_collections(config, pages, browse) {
  /** Each link of the ribbon is a collection of pages, apart from every other: the build stops where two overlap or one names what is
   *  not there, and lists the pages in none. */
  const links = config.display.ribbon
  if (links === 'pages' || !links.length) return
  const { check } = await import('../components/collections.mjs')
  const apart = [config.posts?.path, browse].filter(place => place && place !== '/')
  const { wrong, loose } = check(links, ['/', ...apart, ...pages.map(page => page.url)], apart)
  if (wrong.length) throw new Error(`mndsite.yaml: 'display.ribbon': ${wrong.join('; ')}`)
  if (!loose.length) return
  console.warn(`  Warning: ${loose.length} page(s) in no collection of the ribbon. List them in a link's 'pages', or give one link 'pages: all'`)
  for (const url of loose.slice(0, 5)) console.warn(`    ${url}`)
}


function reading_order(pages, nav_order) {
  /** Pages as the sidebar lists them: a folder's index first, then its pages and folders in turn. */
  const folders = new Map([['', []]])
  const hold = dir => {
    if (folders.has(dir)) return
    folders.set(dir, [])
    const up = dir.includes('/') ? path.posix.dirname(dir) : ''
    hold(up)
    folders.get(up).push({ slug: path.posix.basename(dir), dir })
  }
  for (const page of pages) {
    const at = page.url.slice(1)
    const dir = page.slug === 'index' ? at : at.includes('/') ? path.posix.dirname(at) : ''
    hold(dir)
    folders.get(dir).push({ slug: page.slug, page })
  }
  const walk = dir => sort_entries(folders.get(dir), dir, nav_order)
    .flatMap(node => node.page ?? walk(node.dir))
  return walk('')
}


function sections_of(page, src, max = 160) {
  /** A page's sections, a title and an opening line each. */
  return section_tree(extract_content(page_text(source_of(page, src)))).sections.map(section => ({
    title: plain_text(section.name.replace(/\s*\[#[^\]]+\]\s*$/, '')),
    text: first_paragraph(section.content, max) || '',
  }))
}


function made_of(page, src) {
  /** What a page is made of: its sections, each with its length and the blocks it has, and the blocks of it all. */
  const body = extract_content(page_text(source_of(page, src)))
  const whole = node => [node.content, ...node.children.map(whole)].join('\n\n')
  const tree = section_tree(body).sections
  const holds = blocks_of(body)
  // What a component shows is known only of the page
  for (const kind of page.shows ?? []) holds[kind] ??= 1
  const sections = sections_of(page, src, 120).slice(0, 24).map(({ title, text }, i) =>
    ({ title, body: text.replace(/^([-*+]|\d+\.)\s+/, ''), size: word_count(whole(tree[i])), holds: blocks_of(whole(tree[i])) }))
  return { holds, sections }
}


function stack_index(pages, src) {
  /** Each page's sections by its url: its cards in a stack. */
  return Object.fromEntries(pages.map(page => [page.url, sections_of(page, src)]))
}


async function generate(config) {
  const src = config.content
  console.log(`\nIngesting from: ${src}`)

  const assets = copy_content_assets(src)
  if (assets.length) console.log(`  Copied _assets/ (${assets.length} file(s))`)

  _read = new Map()
  _numbered = {}
  _keep = keeper({ content: src, dir: config.dir ?? src, assets: TARGET.assets })
  _cards = read_site_system(config, claimed(src, config))
  _drawn = { count: 0 }
  if (_cards) {
    _mndmap ??= await import('mndmap')
    console.log(`  Read ${_cards.system.cards.filter(c => !c.outside).length} system card(s)`)
    for (const line of _cards.advice.slice(0, 5)) console.log(`    Tip: ${line}`)
  }

  const { pages } = ingest_dir(src, TARGET.pages, '', config)
  const entries = feed_entries(pages, config.posts)
  write_posts_page(config, pages)
  const browse = write_browse_page(config)
  const cards_view = write_cards_page(config)
  write_landing_page(config)
  await check_collections(config, pages, browse)
  const gone = config.profile?.pages.find(place => !pages.some(({ url }) => url === `/${place}` || url.startsWith(`/${place}/`)))
  if (gone !== undefined) throw new Error(`mndsite.yaml: 'profile.pages' lists '${gone}', which is no page or folder`)
  pages.sort((a, b) => a.url.localeCompare(b.url))
  fs.mkdirSync(TARGET.public, { recursive: true })
  const readingPages = pages.filter(page => page.reading_cards)
  const readingFiles = readingPages.map(page => path.join(TARGET.pages, path.dirname(page.source), page.slug + '.mdx'))
  const sectionIndexes = readingFiles.length ? JSON.parse(execFileSync(
    process.execPath, [path.join(__dirname, 'index-reading-cards.mjs')],
    {
      // Nextra looks for pages/ in its working directory when the compiler loads.
      cwd: path.dirname(TARGET.pages),
      input: JSON.stringify(readingFiles), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
    },
  )) : []
  const sectionsByPage = new Map()
  for (const [index, page] of readingPages.entries()) {
    const cards = sectionIndexes[index]
    if (cards.length) {
      page.reading_cards = cards.filter(card => card.level === 2).map(card => card.id)
      sectionsByPage.set(page.url, cards)
    } else {
      delete page.reading_cards
    }
  }
  // One spare, as a post's own sidebar leaves itself out
  const recent_posts = (config.posts?.path || config.rss ? entries : []).slice(0, 4)
    .map(({ page }) => ({ href: page.url, name: page.name, ...(page.published && { date: page.published }) }))
  const ordered = reading_order(pages, config.nav_order)
  write_systems(config, ordered, src)
  // What a drawing opens in, on its page or on a slide
  if (_cards || cards_view) fs.cpSync(path.join(ROOT, 'vendor', 'reader'), path.join(TARGET.public, READER), { recursive: true })
  const metadata = { browse, ...(cards_view && { cards: cards_view }), pages: ordered, ...(recent_posts.length && { recent_posts }), ...(Object.keys(_numbered).length && { numbered: _numbered }) }
  fs.writeFileSync(TARGET.meta, JSON.stringify(metadata, null, 2) + '\n')
  const search = Object.fromEntries(pages.map(page => {
    const body = extract_content(page_text(source_of(page, src)))
    const text = toSearchText(body)
    const cards = sectionsByPage.get(page.url)
    return [page.url, cards ? { text, cards } : text]
  }))
  fs.writeFileSync(path.join(TARGET.public, 'search-index.json'), JSON.stringify(search) + '\n')
  fs.writeFileSync(path.join(TARGET.public, 'stacks.json'), JSON.stringify(stack_index(pages, src)) + '\n')
  fs.writeFileSync(path.join(TARGET.public, 'mnd.json'), JSON.stringify(identity(config, { app: _shown.app, shown: _shown.decks, media: _shown.media, order: ordered, system: _cards && _cards.system })) + '\n')
  const cards = await post_cards(config, entries)
  write_post_feed(config, cards)
  write_rss(TARGET.public, entries, config, cards)
  console.log(`  Wrote site metadata (${pages.length} pages) to public/site-meta.json`)

  for (const name of ['_app.jsx', '_document.jsx']) {
    fs.copyFileSync(path.join(ROOT, name), path.join(TARGET.pages, name))
  }

  const custom = sync_components(config.components)
  if (custom.length) console.log(`  Synced ${custom.length} custom component(s) into components/custom/`)

  const sheets = sync_styles(config.styles)
  if (sheets.length) console.log(`  Synced ${sheets.length} stylesheet(s) into site-styles/`)

  const extra = sync_assets(config.assets)
  if (extra.length) console.log(`  Synced ${extra.length} asset(s) into public/assets/`)

  if (_warnings.length) {
    console.warn(`  Warning: ${_warnings.length} unresolvable reference(s) — upstream must emit final routes`)
    for (const link of _warnings.slice(0, 5)) console.warn(`    ${link}`)
  }

  console.log(`  Mirrored source tree into pages/`)
  console.log('Done.\n')

}

async function run(config) {
  // A colormap's rules are checked before anything is written
  if (config.colormap) {
    const { problems } = await import('mndmap/colormap')
    const found = problems(config.colormap.map)
    if (found.length) throw new Error(`theme.colormap: ${found.join(' ')}`)
  }
  const staging = fs.mkdtempSync(path.join(os.tmpdir(), 'mndsite-stage-'))
  const live = build_targets(config.root || ROOT)
  TARGET = build_targets(staging)
  _warnings = []
  _shown = { decks: [], media: [], app: '', moved: [] }
  _cards = null
  try {
    await generate(config)
    fs.mkdirSync(live.public, { recursive: true })
    fs.mkdirSync(path.dirname(live.custom), { recursive: true })
    for (const key of ['assets', 'custom', 'meta', 'styles']) sync_output(TARGET[key], live[key])
    for (const name of ['assets', 'mnd.json', 'stacks.json', 'post-feed.json', 'search-index.json', DATA, PAGES, READER]) {
      sync_output(path.join(TARGET.public, name), path.join(live.public, name))
    }
    if (config.rss) for (const name of SUBSCRIPTION_FILES) {
      sync_output(path.join(TARGET.public, name), path.join(live.public, name))
    }
    else write_rss(live.public, [], config)
    sync_output(TARGET.pages, live.pages)
    return { moved: [..._shown.moved, ...(config.moved ?? [])] }
  } finally {
    TARGET = build_targets(ROOT)
    fs.rmSync(staging, { recursive: true, force: true })
  }
}


module.exports = {
  parse_fm, strip_fm, page_text, fm_block, set_fm_title, fallback_title, auto_index, sort_entries, extract_content,
  norm_path, slug_to_title, sync_assets, sync_components, sync_output, set_target_root, run,
}


async function ingest_local(content) {
  const config = load_config(DEFAULT_CONFIG_PATH, { content })
  await run(config)
  write_site_config(config)
}


if (require.main === module) {
  ingest_local(process.argv[2]).catch(err => { console.error(err.message); process.exit(1) })
}
