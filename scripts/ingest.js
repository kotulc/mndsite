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
 * - Reads the site's system cards, writes them to public/system.json with a deck that plays them,
 *   and gives them pages of their own (`system.js`)
 * - Writes each page's sections, for stacks of pages, to public/stacks.json
 * - Auto-generates _meta.json at each level; sort order: nav_order > alpha
 * - Puts a site's web app in a page of its own (`layout: app`)
 * - Generates missing landing pages and the root landing_page redirect
 *
 * Does not extract keywords, run embeddings, flatten directories, or rewrite links.
 *
 * Usage: node scripts/ingest.js [source-dir]   (default: docs/)
 */
const fs = require('fs')
const path = require('path')
const os = require('os')
const { randomUUID } = require('crypto')
const { execFileSync } = require('child_process')
const yaml = require('js-yaml')
const { DEFAULT_CONFIG_PATH, load_config, write_site_config } = require('./config')
const meta = require('./meta')
const { first_paragraph, plain_text, section_tree } = require('./text')
const { block_markup, decks_in, without_blocks } = require('./blocks')
const { identity } = require('./identity')
const { DATA, PAGES, DECK, READER, prepare_shown, read_site_system, write_pages } = require('./system')
const { front, outline, system_of_pages } = require('./cards')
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
    meta:   path.join(pub, 'site-meta.json'),
  }
}


let TARGET = build_targets(ROOT)
let _warnings = []
let _shown = { decks: [], app: '' }   // what the site's identity tells of its pages

let _mndmap = null   // draws the cards, for a site that has them
let _drawn = { count: 0 }
let _cards = null   // the site's system cards, and `pages`: where its generated folders are read from

function source_of(page, src) {
  /** The file a page was read from: the site's content, or the pages its cards were written out as. */
  return path.join(page.system ? _cards.pages : src, page.source)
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
  let out = content
    .replace(/\]\(\.\.\/_assets\//g, '](/_assets/')
    .replace(/\]\(\.\/_assets\//g, '](/_assets/')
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


function prepare_body(raw) {
  let body = strip_fm(raw)
  // Escape the page's own SVG first: inlined files are already safe in a string
  body = escape_svg_for_mdx(body)
  // Code fences and spans show references as written; odd parts of the split are code
  return body.split(/(```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]*`)/)
    .map((part, i) => i % 2 ? part : rewrite_asset_refs(part)).join('')
}


function extract_content(mdx) {
  const body = strip_fm(mdx)
  let in_fence = false
  const lines = body.split('\n').filter(line => {
    if (/^```/.test(line)) { in_fence = !in_fence; return true }
    if (in_fence) return true
    if (/^import\s/.test(line)) return false
    if (/^<[A-Z][^\n>]*\/>\s*$/.test(line)) return false
    return true
  })
  return lines.join('\n').trimStart().replace(/^#\s+.+\r?\n?/, '').trim()
}


function toSearchText(markdown) {
  return plain_text(markdown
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
    else { fs.copyFileSync(sf, df); copied.push(f) }
  }
  return copied
}


function copy_content_assets(src_dir) {
  /** Copy content-root _assets/ into public/_assets/ (mndmap handoff contract). */
  const asset_src = path.join(src_dir, '_assets')
  if (!fs.existsSync(asset_src) || !fs.statSync(asset_src).isDirectory()) return []
  return copy_dir(asset_src, TARGET.assets)
}


function page_text(file) {
  /** What a page says, for search, excerpts and cards: a landing page with its parts, without
   *  its section settings. */
  const raw = fs.readFileSync(file, 'utf8').replace(/\r\n?/g, '\n')
  const fm = parse_fm(raw)
  return without_blocks(is_landing(fm) ? without_settings(with_parts(raw, fm, file)) : raw)
}


function ingest_page(src_entry, dest_dir, rel, slug, base, config) {
  const own = fs.readFileSync(src_entry, 'utf8').replace(/\r\n?/g, '\n')
  const fm  = parse_fm(own)
  const raw = with_parts(own, fm, src_entry)

  const frontmatter = config.frontmatter || {}
  // A null mapping disables the field, so no frontmatter key names the title at all.
  const key   = 'title' in frontmatter ? frontmatter.title : 'title'
  const title = (key && meta.field_value(fm, key)) || fallback_title(src_entry, rel, slug, base, config.title)

  const dest = path.join(dest_dir, `${slug}.mdx`)
  const source = [rel, path.basename(src_entry)].filter(Boolean).join('/')
  const text = prepare_body(raw)
  const parts = [...(rel ? rel.split('/') : []), ...(slug === 'index' ? [] : [slug])]
  const url   = '/' + parts.join('/') || '/'
  const listing = config.feed?.path && url === config.feed.path
  const app = fm.layout === 'app'
  const bare = app || is_landing(fm)
  const depth = listing || bare ? 0 : readingDepth(fm, config)
  const component = name => path.relative(dest_dir, path.join(TARGET.custom, '..', name)).split(path.sep).join('/')
  const body = app ? app_markup(text, fm, title, source, component('AppFrame'))
    : is_landing(fm) && fm.sections ? landing_markup(text, fm, source) : text
  const drawn = block_markup(body, source, component, prepare_shown(_cards, _mndmap, _drawn))
  // Nextra calls a page without its columns `raw`
  const block = bare ? fm_block(raw).replace(/^layout:.*$/m, 'layout: raw') : fm_block(raw)
  fs.writeFileSync(dest, set_fm_title(block, title) + readingMarkup(drawn, depth, fm.reading_cards, component('ReadingArticle')))
  check_refs(body, url)

  const page = meta.build_page({
    slug,
    title,
    url,
    // The page as written: inlined SVGs and image tags are not part of its text
    content: strip_fm(page_text(src_entry)),
    source,
    created: fs.statSync(src_entry).mtime.toISOString().slice(0, 10),
    fm,
  }, config)
  // A page made from the cards: no app of the site's own
  if (_cards && src_entry.startsWith(_cards.pages + path.sep)) page.system = slug === 'index' ? true : slug
  if (app && !page.system) _shown.app ||= url
  const decks = [...decks_in(body, source), ...[...body.matchAll(/<Deck\s[^>]*\bsrc="([^"]+)"/g)].map(found => ({ deck: found[1] }))]
  _shown.decks.push(...decks.map(({ deck, title, text }) => ({ page, deck: String(deck), title: title && String(title), text: text && String(text) })))
  if (depth) page.reading_cards = true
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
  if (!rel && _cards) {
    for (const name of Object.keys(_cards.folders)) {
      if (entries.some(([entry]) => entry.replace(/\.mdx?$/, '') === name)) {
        const key = config.cards.path === `/${name}` ? 'path' : 'components'
        throw new Error(`mndsite.yaml: the site's cards would be published at /${name}/, where the content has a page of its own. Set 'cards: { ${key}: /another-name/ }'`)
      }
      entries.push([name, path.join(_cards.pages, name)])
    }
  }
  for (const [entry, src_entry] of entries) {
    const stat = fs.statSync(src_entry)
    if (entry === '_assets' || entry === PARTS) continue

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

    const is_md  = entry.endsWith('.md')
    const is_mdx = entry.endsWith('.mdx')
    if (!is_md && !is_mdx) continue
    if (is_draft(parse_fm(fs.readFileSync(src_entry, 'utf8')), config)) continue

    const base = path.basename(entry, is_mdx ? '.mdx' : '.md')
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
  const meta_pairs = sorted.map(node => [node.slug, node.name])
  if (generated_index) meta_pairs.unshift(['index', generated_index])
  write_meta(path.join(dest_dir, '_meta.json'), meta_pairs)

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

function add_meta_entry(directory, slug, value) {
  const file = path.join(directory, '_meta.json')
  const entries = fs.existsSync(file) ? Object.entries(JSON.parse(fs.readFileSync(file, 'utf8'))) : []
  write_meta(file, [...entries, [slug, value]])
}

function write_feed_page(config, pages) {
  const feed = config.feed
  if (!feed?.path) return
  const authored = pages.some(page => page.url === feed.path)

  const parts = feed.path.split('/').filter(Boolean)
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

  if (!authored) fs.writeFileSync(landing, '---\ntitle: "Feed"\npagination: false\n---\n\n# Feed\n')
  const root = '../'.repeat(parts.length + Number(index))
  fs.appendFileSync(landing, `\n\nimport PublishedFeed from '${root}components/feed/PublishedFeed'\n\n<PublishedFeed />\n`)
}

// Card data for each feed entry, shared by the post feed and the JSON Feed.
async function post_cards(config, entries) {
  const { card_meta } = await import('../components/feed/card-meta.mjs')
  const cards = entries.map(({ page }) => {
    const raw = fs.readFileSync(source_of(page, config.content), 'utf8')
    const frontmatter = parse_fm(raw)
    const sources = Array.isArray(frontmatter.sources) ? frontmatter.sources.filter(source => typeof source?.url === 'string')
      .map(source => Object.fromEntries(['url', 'kind', 'title', 'publisher', 'description', 'image_url', 'audio_url', 'video_url', 'placement']
        .filter(key => typeof source[key] === 'string').map(key => [key, source[key]]))) : []
    return {
      id: page.url, title: page.name, date: page.published, summary: page.desc || page.excerpt,
      body: strip_fm(raw).replace(/^\s*#\s+.+\r?\n?/, ''), path: page.source,
      href: page.url, sources, ...card_meta(frontmatter, config.frontmatter?.facets),
    }
  })
  return cards
}

function write_post_feed(config, cards) {
  // Empty without a feed: the sidebar's own feed parts read it in any site
  fs.writeFileSync(path.join(TARGET.public, 'post-feed.json'), JSON.stringify(config.feed?.path ? cards : []) + '\n')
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

function write_cards_view(config, pages) {
  /** The site as cards, in the explorer, and where that is. Its pages (`pages.json`) stand in the card that holds the
   *  rest; without system cards they are all there is. A site with `display.pages` off keeps its pages out of it. */
  const listed = config.display.pages
  if (listed) {
    // What is a card already is not a page of one too
    const own = pages.filter(page => !page.system)
    const system = system_of_pages({ title: config.title, description: config.description, pages: own.map(({ name, url, desc, excerpt, links, metrics, folder_title }) =>
      ({ name, url, desc: desc || excerpt, links, size: metrics?.word_count, folder: folder_title })) })
    fs.writeFileSync(path.join(TARGET.public, PAGES), JSON.stringify(system) + '\n')
    if (_cards && own.length) {
      const pages_of = { at: PAGES, ...outline(system) }
      const holder = _cards.system.cards.find(c => c.id === front(_cards.system))
      Object.assign(holder ?? _cards.system, { pages: pages_of })
      fs.writeFileSync(path.join(TARGET.public, DATA), JSON.stringify(_cards.system) + '\n')
    }
  }
  if (_cards) return `/${_cards.system.explorer.replace(/\/$/, '')}`
  return listed && write_free_page('cards', { toc: false }, () => app_page('Cards', `/${READER}/?system=../${PAGES}`))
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


function stack_index(pages, src) {
  /** Each page's sections by its url, a title and an opening line each: its cards in a stack. */
  return Object.fromEntries(pages.map(page => {
    const body = extract_content(page_text(source_of(page, src)))
    return [page.url, section_tree(body).sections.map(section => ({
      title: plain_text(section.name.replace(/\s*\[#[^\]]+\]\s*$/, '')),
      text: first_paragraph(section.content, 160) || '',
    }))]
  }))
}


async function generate(config) {
  const src = config.content
  console.log(`\nIngesting from: ${src}`)

  const assets = copy_content_assets(src)
  if (assets.length) console.log(`  Copied _assets/ (${assets.length} file(s))`)

  _cards = read_site_system(config)
  _drawn = { count: 0 }
  if (_cards) {
    _mndmap ??= await import('mndmap')
    _cards.pages = path.join(TARGET.root, 'cards')
    _cards.folders = write_pages(_cards, _cards.pages, config)
    config.nav_order = { ..._cards.folders, ...config.nav_order }
    fs.mkdirSync(TARGET.public, { recursive: true })
    fs.writeFileSync(path.join(TARGET.public, DATA), JSON.stringify(_cards.system) + '\n')
    fs.writeFileSync(path.join(TARGET.public, DECK), _cards.deck)
    console.log(`  Read ${_cards.system.cards.filter(c => !c.outside).length} system card(s) into ${config.cards.path}/`)
    for (const line of _cards.advice.slice(0, 5)) console.log(`    Tip: ${line}`)
  }

  const { pages } = ingest_dir(src, TARGET.pages, '', config)
  const entries = feed_entries(pages, config.feed)
  write_feed_page(config, pages)
  const browse = write_browse_page(config)
  write_landing_page(config)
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
  const recent_posts = (config.feed?.path || config.rss ? entries : []).slice(0, 4)
    .map(({ page }) => ({ href: page.url, name: page.name, ...(page.published && { date: page.published }) }))
  const ordered = reading_order(pages, config.nav_order)
  const cards_view = write_cards_view(config, ordered)
  if (cards_view) fs.cpSync(path.join(ROOT, 'vendor', 'reader'), path.join(TARGET.public, READER), { recursive: true })
  const metadata = { browse, ...(cards_view && { cards: cards_view }), pages: ordered, ...(recent_posts.length && { recent_posts }) }
  fs.writeFileSync(TARGET.meta, JSON.stringify(metadata, null, 2) + '\n')
  const search = Object.fromEntries(pages.map(page => {
    const body = extract_content(page_text(source_of(page, src)))
    const text = toSearchText(body)
    const cards = sectionsByPage.get(page.url)
    return [page.url, cards ? { text, cards } : text]
  }))
  fs.writeFileSync(path.join(TARGET.public, 'search-index.json'), JSON.stringify(search) + '\n')
  fs.writeFileSync(path.join(TARGET.public, 'stacks.json'), JSON.stringify(stack_index(pages, src)) + '\n')
  fs.writeFileSync(path.join(TARGET.public, 'mnd.json'), JSON.stringify(identity(config, { app: _shown.app, shown: _shown.decks, system: _cards && _cards.system })) + '\n')
  const cards = await post_cards(config, entries)
  write_post_feed(config, cards)
  write_rss(TARGET.public, entries, config, cards)
  console.log(`  Wrote site metadata (${pages.length} pages) to public/site-meta.json`)

  for (const name of ['_app.jsx', '_document.jsx']) {
    fs.copyFileSync(path.join(ROOT, name), path.join(TARGET.pages, name))
  }

  const custom = sync_components(config.components)
  if (custom.length) console.log(`  Synced ${custom.length} custom component(s) into components/custom/`)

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
  _shown = { decks: [], app: '' }
  _cards = null
  try {
    await generate(config)
    fs.mkdirSync(live.public, { recursive: true })
    fs.mkdirSync(path.dirname(live.custom), { recursive: true })
    for (const key of ['assets', 'custom', 'meta']) sync_output(TARGET[key], live[key])
    for (const name of ['assets', 'mnd.json', 'stacks.json', 'post-feed.json', 'search-index.json', DATA, DECK, PAGES, READER]) {
      sync_output(path.join(TARGET.public, name), path.join(live.public, name))
    }
    if (config.rss) for (const name of SUBSCRIPTION_FILES) {
      sync_output(path.join(TARGET.public, name), path.join(live.public, name))
    }
    else write_rss(live.public, [], config)
    sync_output(TARGET.pages, live.pages)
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
