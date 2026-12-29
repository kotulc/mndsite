/**
 * YAML config loader for the mndsite CLI.
 * Reads mndsite.yaml, validates it, applies defaults, and generates site.config.js so
 * Next.js and Nextra can consume the config at build time.
 */
const fs   = require('fs')
const path = require('path')
const yaml = require('js-yaml')
const { DEFAULT_THEME, resolve_theme } = require('./theme')


const DEFAULT_CONFIG_PATH = path.join(__dirname, '..', 'mndsite.yaml')

const DISPLAY_ELEMENTS = {
  header:   ['date', 'reading_time', 'facets'],
  toc:      ['description', 'sections', 'media', 'activity', 'related'],
  navbar:   ['theme', 'github', 'feed'],
}

const FACET_COLORS = { blue: 210, violet: 265, amber: 35, rose: 340, green: 150, teal: 190 }
const COLOR_ORDER = Object.keys(FACET_COLORS)
const FACET_SORTS = ['alpha', 'date']

const UNSET_TOKENS = new Set(['', 'none', 'default'])

const FACET_DEFAULTS = {
  categories: { key: ['categories'], label: 'Category', color: 'blue' },
  tags:       { key: ['tags'],       label: 'Tag',      color: 'violet' },
  status:     { key: ['status'],     label: 'Status',     color: 'amber' },
}

// MndSite's all-sites search service, used unless a site names another or none
const SEARCH = {
  global: 'https://trendly-gamma-six.vercel.app/api/mndsearch',
  ping:   'https://trendly-gamma-six.vercel.app/api/ping',
}

const DEFAULTS = {
  icon:           'none',
  icon_mono:      false,
  description:    'none',
  repo_url:       'none',
  network:        'none',
  cards:          './cards',
  rss:            false,
  landing_page:   'none',
  footer:         'default',
  credit:         true,
  theme:          { default: DEFAULT_THEME, color: 'default', typeset: 'sans', navbar: 'none', footer: 'none' },
  display: {
    crumbs: true,
    pages:  true,
    header: ['date', 'reading_time', 'facets'],
    toc:    ['description', 'sections', 'media', 'activity', 'related'],
    navbar: ['theme', 'github', 'feed'],
  },
  nav_order:      {},
  frontmatter: {
    title:        'title',
    description:  ['description', 'desc'],
    date:         'date',
    reading_time: 'reading_time',
    related:      'related',
    facets:         FACET_DEFAULTS,
  },
  content:        './docs',
  output:         './dist',
  components:     'none',
  assets:         'none',
}


function unset(value) {
  return value == null || UNSET_TOKENS.has(String(value).trim().toLowerCase())
}


function optional(value) {
  return unset(value) ? '' : String(value).trim()
}


function resolve_landing_page(raw) {
  const route = optional(raw)
  if (!route || route === '/') return ''
  const normalized = route.replace(/\/$/, '')
  if (typeof raw !== 'string' || !/^\/(?:[\p{L}\p{N}_.~-]+\/)*[\p{L}\p{N}_.~-]+$/u.test(normalized) ||
      normalized.split('/').some(part => part === '.' || part === '..')) {
    throw new Error("mndsite.yaml: 'landing_page' must be a site path such as /about/")
  }
  return normalized
}


function resolve_rss(raw) {
  if (raw == null || raw === false) return null
  try {
    const url = new URL(raw.site_url)
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
      throw new Error()
    }
    url.pathname = url.pathname.replace(/\/+$/, '') + '/'
    return { site_url: url.href }
  } catch {
    throw new Error("mndsite.yaml: 'rss.site_url' must be the absolute public HTTP(S) site URL")
  }
}

function resolve_network(raw) {
  /** `network`: the address of the index this site belongs to (mndfeed), with a slash at its end, or
   *  `/` for a site served by the index itself. Naming one is how a site opts in. */
  if (raw === false || unset(raw)) return ''
  if (raw === '/') return '/'
  try {
    const url = new URL(raw)
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) throw new Error()
    return url.href.replace(/\/*$/, '/')
  } catch {
    throw new Error("mndsite.yaml: 'network' must be the address of an index, such as https://index.example.org/, or none")
  }
}


function resolve_cards(raw, dir) {
  /** `cards`: where the site's system cards are, a folder, a page or a list of them, or `{ from, path,
   *  components, name, title, description }`. Unsaid, a `cards` folder beside the config is read when it holds any. */
  const usual = path.resolve(dir, DEFAULTS.cards)
  if (raw === undefined) return fs.existsSync(usual) ? { from: [usual], path: '/system', components: '/components', name: 'System', found: true } : null
  if (raw === false || (typeof raw !== 'object' && unset(raw))) return null
  const said = typeof raw === 'object' && !Array.isArray(raw) ? raw : { from: raw }
  const odd = Object.keys(said).find(key => !['from', 'path', 'components', 'name', 'title', 'description'].includes(key))
  if (odd) throw new Error(`mndsite.yaml: 'cards' has no '${odd}' (it takes from, path, components, name, title, description)`)
  const from = [said.from ?? DEFAULTS.cards].flat()
  if (!from.length || from.some(f => typeof f !== 'string' || !f.trim())) throw new Error("mndsite.yaml: 'cards' must name a folder of cards, such as ./cards, or a list of pages that hold them")
  const [route, components] = ['path', 'components'].map(key => {
    const usual = key === 'path' ? 'system' : 'components'
    const at = String(said[key] ?? usual).replace(/^\/+|\/+$/g, '')
    if (!/^[a-z0-9][\w-]*$/i.test(at)) throw new Error(`mndsite.yaml: 'cards.${key}' must be one folder of the site, such as /${usual}/`)
    return at
  })
  if (route === components) throw new Error("mndsite.yaml: 'cards.path' and 'cards.components' must be two folders")
  return { from: from.map(f => path.resolve(dir, f)), path: `/${route}`, components: `/${components}`, name: optional(said.name) || 'System', title: optional(said.title), description: optional(said.description) }
}


function resolve_search(raw, network) {
  /** `search.global` (searched from the search bar) and `search.ping` (told the site's URL after
   *  each deploy): absolute HTTP(S) URLs, the network's when the site is in one, else MndSite's
   *  service; `none` turns one off, `search: none` both. */
  if (raw === false || (typeof raw === 'string' && unset(raw))) return null
  // A site the index serves needs no telling: the index built it
  const usual = !network ? SEARCH
    : { global: `${network}api/search`, ping: network === '/' ? 'none' : `${network}api/ping` }
  const search = { ...usual, ...raw }
  const urls = Object.entries(search).filter(([key, value]) => key in SEARCH && !unset(value))
  return urls.length ? Object.fromEntries(urls.map(([key, value]) => [key, service_url(key, value)])) : null
}


function service_url(key, value) {
  /** A search service's absolute HTTP(S) URL, or a path at the address the site is served from. */
  if (key === 'global' && /^\/(?!\/)[^\\\s]*$/.test(value)) return value
  try {
    const url = new URL(value)
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw new Error()
    return url.href
  } catch {
    throw new Error(`mndsite.yaml: 'search.${key}' must be an absolute HTTP(S) URL or none`)
  }
}


function resolve_feed(raw) {
  if (raw == null) return null
  if (typeof raw !== 'object' || Array.isArray(raw) || !Array.isArray(raw.include)) {
    throw new Error("mndsite.yaml: 'feed.include' must be a list of content-relative paths")
  }
  const route = typeof raw.path === 'string' ? raw.path.trim().replace(/^\/+|\/+$/g, '') : ''
  if (raw.path != null && (!route || !/^[\w-]+(?:\/[\w-]+)*$/.test(route))) {
    throw new Error("mndsite.yaml: 'feed.path' must be a site path such as /feed/")
  }
  const include = raw.include.map(value => {
    const entry = typeof value === 'string' ? value.trim() : ''
    if (entry === '.' || entry === './') return './'
    const relative = entry.replace(/^\.\//, '').replace(/\/$/, '')
    if (/[\\:\0]/.test(relative) || relative.split('/').some(part => !part || part === '.' || part === '..')) {
      throw new Error("mndsite.yaml: 'feed.include' must contain paths relative to content")
    }
    return entry.endsWith('/') || !/\.mdx?$/i.test(relative) ? relative + '/' : relative
  })
  if (raw.network != null && typeof raw.network !== 'boolean') throw new Error("mndsite.yaml: 'feed.network' is true or false")
  return { path: route ? '/' + route : '', include: [...new Set(include)], ...(raw.network && { network: true }) }
}


function label_for(name) {
  return name.replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}


function resolve_hue(name, color, index) {
  if (unset(color)) return FACET_COLORS[COLOR_ORDER[index % COLOR_ORDER.length]]
  if (FACET_COLORS[color] != null) return FACET_COLORS[color]
  const hue = Number(color)
  if (Number.isFinite(hue) && hue >= 0 && hue < 360) return hue
  throw new Error(
    `mndsite.yaml: unknown color '${color}' on ${name} — use ${COLOR_ORDER.join(', ')} or a hue 0-359`
  )
}


function as_bool(name, value, fallback = false) {
  if (value == null || value === '') return fallback
  if (typeof value === 'boolean') return value
  throw new Error(`mndsite.yaml: ${name} must be true or false`)
}


function resolve_support(raw) {
  if (raw == null || raw === false) return null
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error("mndsite.yaml: 'support' must be a mapping or false")
  }
  const enabled = as_bool('support.enabled', raw.enabled, true)
  if (!enabled) return null

  const url = resolve_link_url(raw.url)
  if (!url) throw new Error("mndsite.yaml: 'support.url' must be an HTTP(S) URL or a site-relative path starting with /")
  if (raw.title != null && typeof raw.title !== 'string') {
    throw new Error("mndsite.yaml: 'support.title' must be text")
  }
  return { url, title: raw.title?.trim() || 'Support' }
}


function resolve_link_url(raw) {
  const url = typeof raw === 'string' ? raw.trim() : ''
  if (/^\/(?!\/)[^\\\s]*$/.test(url)) return url
  if (/^https?:\/\/[^\\\s]+$/i.test(url)) {
    try { return new URL(url).href }
    catch { return '' }
  }
  return ''
}


function resolve_related_links(raw) {
  if (raw == null) return []
  if (!Array.isArray(raw)) throw new Error("mndsite.yaml: 'related_links' must be a list of title and url entries")
  return raw.map((link, index) => {
    const name = typeof link?.title === 'string' ? link.title.trim() : ''
    const href = resolve_link_url(link?.url)
    if (!name || !href) {
      throw new Error(`mndsite.yaml: 'related_links[${index}]' requires a title and an HTTP(S) URL or site-relative path starting with /`)
    }
    return { name, href }
  })
}


// The icons a navbar link may be drawn as (components/IconLink.jsx)
const LINK_ICONS = ['docs', 'app', 'home']


function resolve_navbar_link(item, index, list = 'navbar') {
  /** A link of `display.navbar` or `display.ribbon`: `{ title, url }` becomes `{ name, href }`. In the
   *  navbar it may be an `icon`, its title the tooltip. */
  const name = typeof item.title === 'string' ? item.title.trim() : ''
  const href = resolve_link_url(item.url)
  if (!name || !href) {
    throw new Error(`mndsite.yaml: 'display.${list}[${index}]' link requires a title and an HTTP(S) URL or site-relative path starting with /`)
  }
  if (item.icon != null && (list !== 'navbar' || !LINK_ICONS.includes(item.icon))) {
    throw new Error(`mndsite.yaml: 'display.${list}[${index}].icon' must be one of ${LINK_ICONS.join(', ')}, in the navbar`)
  }
  return { name, href, ...(item.icon && { icon: item.icon }) }
}


function resolve_ribbon(raw) {
  /** `display.ribbon`: `pages` for the content's top level, `app` for an app page's own bar alone, or the
   *  links to show; none by default. */
  if (unset(raw) || raw === false) return []
  if (raw === 'pages' || raw === 'app') return raw
  if (!Array.isArray(raw)) throw new Error("mndsite.yaml: 'display.ribbon' must be 'pages', 'app', none, or a list of { title, url } links")
  return raw.map((item, i) => {
    const link = resolve_navbar_link(item || {}, i, 'ribbon')
    if (!link.href.startsWith('/')) throw new Error(`mndsite.yaml: 'display.ribbon[${i}]' leaves the site: the ribbon holds its own sections, as paths starting with /`)
    if (item.pages == null) return link
    const pages = [item.pages].flat().map(page => typeof page === 'string' ? page.replace(/^\/+|\/+$/g, '') : '')
    if (!pages.length || pages.some(page => !page)) throw new Error(`mndsite.yaml: 'display.ribbon[${i}].pages' lists the group's pages and folders, such as [guide, network/join]`)
    return { ...link, pages }
  })
}


function resolve_credit(raw) {
  /** `credit`: MndSite's own link, none, or a link of the site's in its place. */
  if (!raw || typeof raw !== 'object') return as_bool('credit', raw, DEFAULTS.credit)
  const title = optional(raw.title)
  const url = resolve_link_url(raw.url)
  if (!title || !url || url.startsWith('/')) throw new Error("mndsite.yaml: 'credit' must be true, false, or a { title, url } link to an HTTP(S) address")
  return { title, url }
}


function normalize_key_list(key, path_label) {
  if (key == null || key === '') throw new Error(`mndsite.yaml: ${path_label} requires a 'key'`)
  const list = Array.isArray(key) ? key : [key]
  if (!list.length) throw new Error(`mndsite.yaml: ${path_label}.key must be a non-empty list`)
  return list.map(v => String(v).trim())
}


function resolve_facet(name, spec, index) {
  const cfg = { ...spec }
  cfg.key = normalize_key_list(cfg.key, `frontmatter.facets.${name}`)
  cfg.label = cfg.label || label_for(name)
  cfg.sort  = cfg.sort || 'alpha'
  cfg.hue   = resolve_hue(`frontmatter.facets.${name}`, cfg.color, index)

  if (!FACET_SORTS.includes(cfg.sort)) {
    throw new Error(
      `mndsite.yaml: unknown frontmatter.facets.${name}.sort '${cfg.sort}' — use ${FACET_SORTS.join(', ')}`
    )
  }
  return cfg
}


function resolve_facets(raw) {
  const entries = Object.entries(raw || FACET_DEFAULTS)
  return Object.fromEntries(entries.map(([name, spec], i) => [name, resolve_facet(name, spec || {}, i)]))
}


function header_field_keys(facets) {
  const keys = []
  const add = key => { if (key && !keys.includes(key)) keys.push(key) }
  for (const spec of Object.values(facets || {})) {
    for (const key of spec.key) add(key)
  }
  return keys
}


function resolve_display(raw, facets) {
  const raw_display = { ...raw }
  for (const list of Object.keys(raw_display)) {
    if (['crumbs', 'pages', 'ribbon'].includes(list)) continue
    if (!DISPLAY_ELEMENTS[list]) {
      throw new Error(
        `mndsite.yaml: unknown display list '${list}' — use ${[...Object.keys(DISPLAY_ELEMENTS), 'ribbon', 'crumbs', 'pages'].join(', ')}`
      )
    }
  }

  const cfg = { ...DEFAULTS.display, ...raw_display }
  cfg.crumbs = as_bool('display.crumbs', raw_display.crumbs, DEFAULTS.display.crumbs)
  cfg.pages = as_bool('display.pages', raw_display.pages, DEFAULTS.display.pages)
  // Once the icon of the page list, which the search box and the sidebar's View now open
  if (Array.isArray(cfg.navbar)) cfg.navbar = cfg.navbar.filter(item => item !== 'browse')

  cfg.ribbon = resolve_ribbon(raw_display.ribbon)

  const field_keys = header_field_keys(facets)

  for (const [list, allowed] of Object.entries(DISPLAY_ELEMENTS)) {
    const items = cfg[list]
    if (!Array.isArray(items)) throw new Error(`mndsite.yaml: display.${list} must be a list`)
    // The navbar also takes text links, among its icons
    if (list === 'navbar') {
      cfg.navbar = items.map((item, i) => item && typeof item === 'object' ? resolve_navbar_link(item, i) : item)
    }

    const valid = list === 'header'
      ? [...allowed, ...Object.keys(facets), ...field_keys]
      : allowed
    for (const item of cfg[list]) {
      if (typeof item === 'object' && list === 'navbar') continue
      if (!valid.includes(item)) {
        throw new Error(`mndsite.yaml: unknown display.${list} element '${item}' — use ${valid.join(', ')}`)
      }
    }
  }
  return cfg
}


function resolve_frontmatter(raw) {
  const raw_fm = raw || {}
  const facets = resolve_facets({ ...FACET_DEFAULTS, ...(raw_fm.facets || {}) })
  const cfg = { ...DEFAULTS.frontmatter, ...raw_fm }
  delete cfg.facets

  const mappings = Object.fromEntries(Object.entries(cfg).map(([name, key]) =>
    [name, Array.isArray(key) ? key : (unset(key) ? null : String(key))]
  ))
  mappings.facets = facets
  return mappings
}


function resolve_colormap(value, dir) {
  /** `theme.colormap`: a colormap file (`colors.yaml`) or `{ file, facet }`, read beside the config;
   *  the facet whose labels it colours defaults to `tags`. Its rules are checked at ingest. */
  if (value == null || value === 'none') return null
  const { file, facet = 'tags' } = typeof value === 'string' ? { file: value } : value
  if (typeof file !== 'string' || !file) throw new Error("mndsite.yaml: 'theme.colormap' needs a file")
  const map = yaml.load(fs.readFileSync(path.resolve(dir, file), 'utf8'))
  if (!map || typeof map !== 'object' || !Array.isArray(map.rules) || !['tag', 'kind', 'folder'].includes(map.by)) {
    throw new Error(`${file}: a colormap needs 'by' (tag, kind or folder) and a list of 'rules'`)
  }
  return { facet, map }
}


function load_config(yaml_path, { content, output } = {}) {
  const abs  = path.resolve(yaml_path)
  const dir  = path.dirname(abs)
  const raw  = yaml.load(fs.readFileSync(abs, 'utf8'))
  const cfg  = { ...DEFAULTS, ...raw }

  if (!cfg.title) throw new Error(`mndsite.yaml: 'title' is required`)

  for (const key of ['description', 'repo_url', 'footer', 'components', 'assets']) {
    cfg[key] = optional(cfg[key])
  }
  const icon = optional(cfg.icon)
  cfg.icon = icon ? '/' + icon.replace(/^\/+/, '') : ''
  cfg.icon_mono = raw.icon_mono === 'accent' ? 'accent'
    : as_bool('icon_mono', raw.icon_mono, DEFAULTS.icon_mono)
  cfg.landing_page = resolve_landing_page(cfg.landing_page)
  cfg.rss = resolve_rss(raw.rss)
  cfg.support = resolve_support(raw.support)
  cfg.related_links = resolve_related_links(raw.related_links)
  cfg.feed = resolve_feed(raw.feed)
  cfg.network = resolve_network(raw.network)
  cfg.cards = resolve_cards(raw.cards, dir)
  cfg.search = resolve_search(raw.search, cfg.network)
  cfg.credit = resolve_credit(raw.credit)
  const readingCards = raw.reading_cards
  if (readingCards != null && readingCards !== false &&
    (typeof readingCards !== 'object' || ![2, 3].includes(readingCards.max_depth))) {
    throw new Error("mndsite.yaml: 'reading_cards.max_depth' must be 2 or 3")
  }

  const { colormap, ...theme } = { ...DEFAULTS.theme, ...(raw.theme || {}) }
  cfg.colormap = resolve_colormap(colormap, dir)
  theme.navbar = optional(theme.navbar)
  theme.footer = optional(theme.footer)

  cfg.theme       = resolve_theme(theme)
  cfg.frontmatter = resolve_frontmatter(raw.frontmatter)
  cfg.display = resolve_display(raw.display, cfg.frontmatter.facets)
  cfg.dir         = dir

  cfg.content = path.resolve(dir, cfg.content)
  cfg.output  = path.resolve(dir, cfg.output)
  if (cfg.components) cfg.components = path.resolve(dir, cfg.components)
  if (cfg.assets)     cfg.assets     = path.resolve(dir, cfg.assets)
  if (content) cfg.content = path.resolve(content)
  if (output)  cfg.output  = path.resolve(output)

  return cfg
}


function write_site_config(config, dest_dir) {
  const dir  = dest_dir || path.join(__dirname, '..')
  const keys = [
    'title', 'icon', 'icon_mono', 'repo_url', 'feed', 'network', 'search', 'landing_page', 'rss',
    'description', 'footer', 'credit',
    'support',
    'theme', 'colormap', 'nav_order', 'frontmatter',
    'display', 'related_links',
    ...(config.reading_cards != null ? ['reading_cards'] : []),
  ]
  const values = Object.fromEntries(keys.map(k => [k, config[k]]))
  const body = Object.entries(values)
    .map(([k, v]) => `  ${k}: ${JSON.stringify(v)}`)
    .join(',\n')

  const file = path.join(dir, 'site.config.js')
  const source = `/** Generated by mndsite CLI — do not edit */\nmodule.exports = {\n${body},\n}\n`
  if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== source) fs.writeFileSync(file, source)
}


module.exports = {
  load_config, write_site_config, unset, DEFAULT_CONFIG_PATH, DEFAULTS, FACET_COLORS, FACET_DEFAULTS,
}
