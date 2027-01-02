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
  navbar:   ['github', 'posts', 'theme'],
}

// The footer's own link: the home of the tools a site is built with
const CREDIT = { title: 'Powered by MndSite', url: 'https://mndspace.io/' }

const FACET_COLORS = { blue: 210, violet: 265, amber: 35, rose: 340, green: 150, teal: 190 }
const COLOR_ORDER = Object.keys(FACET_COLORS)
const FACET_SORTS = ['alpha', 'date']

const UNSET_TOKENS = new Set(['', 'none', 'default'])

const FACET_DEFAULTS = {
  categories: { key: ['categories'], label: 'Category', color: 'blue' },
  tags:       { key: ['tags'],       label: 'Tag',      color: 'violet' },
  status:     { key: ['status'],     label: 'Status',     color: 'amber' },
}

// The services a site may name: one that searches other sites too, and one told of each deploy
const SEARCH = ['global', 'ping']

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
    navbar: ['github', 'posts', 'theme'],
  },
  nav_order:      {},
  nav_closed:     [],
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
  styles:         'none',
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
  /** `network`: the address of the index this site belongs to (its hub), with a slash at its end, or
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
  /** `cards`: where the site's system cards are, a folder, a page or a list of them, or `{ from, title, description, explorer }`:
   *  `explorer` is a page of the site's own, or an app on another, that explores them in place of `/cards/`. Unsaid, a `cards`
   *  folder beside the config is read when it holds any. */
  const usual = path.resolve(dir, DEFAULTS.cards)
  if (raw === undefined) return fs.existsSync(usual) ? { from: [usual], found: true } : null
  if (raw === false || (typeof raw !== 'object' && unset(raw))) return null
  const said = typeof raw === 'object' && !Array.isArray(raw) ? raw : { from: raw }
  const odd = Object.keys(said).find(key => !['from', 'title', 'description', 'explorer'].includes(key))
  if (odd) throw new Error(`mndsite.yaml: 'cards' has no '${odd}' (it takes from, title, description, explorer)`)
  const from = [said.from ?? DEFAULTS.cards].flat()
  if (!from.length || from.some(f => typeof f !== 'string' || !f.trim())) throw new Error("mndsite.yaml: 'cards' must name a folder of cards, such as ./cards, or a list of pages that hold them")
  const explorer = optional(said.explorer)
  if (explorer && !/^(https?:\/\/[^\s?#]+|(\/[\w-]+)*)\/$/.test(explorer)) throw new Error("mndsite.yaml: 'cards.explorer' must be a page of the site, such as /app/, or the address of another's, ending with /")
  return { from: from.map(f => path.resolve(dir, f)), title: optional(said.title), description: optional(said.description), ...(explorer && { explorer }) }
}


function resolve_search(raw, network) {
  /** `search.global` (searched from the search bar) and `search.ping` (told the site's URL after
   *  each deploy): absolute HTTP(S) URLs. A network answers the first. The second is for a live server, so
   *  it is only used where the site names one; `search: none` turns both off. */
  if (raw === false || (typeof raw === 'string' && unset(raw))) return null
  const search = { ...(network && { global: `${network}api/search` }), ...raw }
  const urls = Object.entries(search).filter(([key, value]) => SEARCH.includes(key) && !unset(value))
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


function resolve_posts(raw) {
  /** `posts`: the page of the site's dated pages, which folders they are in, and with `network` the Feed of the other sites' posts. */
  if (raw == null) return null
  if (typeof raw !== 'object' || Array.isArray(raw) || !Array.isArray(raw.include)) {
    throw new Error("mndsite.yaml: 'posts.include' must be a list of content-relative paths")
  }
  const route = typeof raw.path === 'string' ? raw.path.trim().replace(/^\/+|\/+$/g, '') : ''
  const front = raw.path === '/'
  if (raw.path != null && !front && (!route || !/^[\w-]+(?:\/[\w-]+)*$/.test(route))) {
    throw new Error("mndsite.yaml: 'posts.path' must be a site path such as /posts/")
  }
  const include = raw.include.map(value => {
    const entry = typeof value === 'string' ? value.trim() : ''
    if (entry === '.' || entry === './') return './'
    const relative = entry.replace(/^\.\//, '').replace(/\/$/, '')
    if (/[\\:\0]/.test(relative) || relative.split('/').some(part => !part || part === '.' || part === '..')) {
      throw new Error("mndsite.yaml: 'posts.include' must contain paths relative to content")
    }
    return entry.endsWith('/') || !/\.mdx?$/i.test(relative) ? relative + '/' : relative
  })
  for (const key of ['network', 'lead']) if (raw[key] != null && typeof raw[key] !== 'boolean') throw new Error(`mndsite.yaml: 'posts.${key}' is true or false`)
  return { path: route || front ? '/' + route : '', include: [...new Set(include)], ...(raw.network && { network: true }), ...(raw.lead && { lead: true }) }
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
  /** `display.ribbon`: `pages` for the content's top level, or the links to show; none by default. `app`, an app's own bar
   *  before 2027, is none: an app has its bar in itself. */
  if (unset(raw) || raw === false || raw === 'app') return []
  if (raw === 'pages') return raw
  if (!Array.isArray(raw)) throw new Error("mndsite.yaml: 'display.ribbon' must be 'pages', none, or a list of { title, url } links")
  return raw.map((item, i) => {
    const link = resolve_navbar_link(item || {}, i, 'ribbon')
    if (!link.href.startsWith('/')) throw new Error(`mndsite.yaml: 'display.ribbon[${i}]' leaves the site: the ribbon holds its own sections, as paths starting with /`)
    if (item.pages == null) return link
    // Every page no other link has
    if (item.pages === 'all') return { ...link, pages: 'all' }
// `/` is the front page alone
    const pages = [item.pages].flat().map(page => typeof page !== 'string' ? '' : page === '/' ? page : page.replace(/^\/+|\/+$/g, ''))
    if (!pages.length || pages.some(page => !page)) throw new Error(`mndsite.yaml: 'display.ribbon[${i}].pages' lists the group's pages and folders, such as [guide, network/join]`)
    return { ...link, pages }
  })
}


function resolve_hub(raw) {
  /** `hub`: the site this one belongs to, the first of its navbar's icons; a path is from the address the site is served at,
   *  whatever folder this one is in. */
  if (raw == null || raw === false || unset(raw)) return null
  const title = optional(raw.title)
  const url = raw.url === '/' ? '/' : resolve_link_url(raw.url)
  if (!title || !url) throw new Error("mndsite.yaml: 'hub' must be a { title, url } link to the site this one belongs to")
  return { title, url }
}


function resolve_mirrors(raw) {
  /** `mirrors`: sites served beside this one under another address than the one its pages name, as `{ published: here }`. */
  if (raw == null) return null
  const entries = typeof raw === 'object' && !Array.isArray(raw) ? Object.entries(raw) : [[]]
  if (entries.some(pair => pair.length !== 2 || pair.some(url => !/^https?:\/\/\S+\/$/.test(String(url))))) {
    throw new Error("mndsite.yaml: 'mirrors' must be pairs of web addresses, each ending with /")
  }
  return Object.fromEntries(entries.sort(([a], [b]) => b.length - a.length))
}


function mirrored(url, mirrors) {
  /** Where `url` is served here, if it is. A host's front page is only itself, as other sites may be in the host's folders. */
  const [place] = url.split(/[?#]/)
  const [from, to] = Object.entries(mirrors ?? {}).find(([from]) => {
    const whole = place.endsWith('/') ? place : `${place}/`
    return new URL(from).pathname === '/' ? whole === from : whole.startsWith(from)
  }) ?? []
  return from ? to + url.slice(Math.min(place.length, from.length)) : url
}


function resolve_moved(raw) {
  /** `moved`: addresses this site had, each with where its page went, on this site or another. */
  if (raw == null) return []
  if (typeof raw !== 'object' || Array.isArray(raw)) throw new Error("mndsite.yaml: 'moved' must be pairs of an old path and where it leads")
  return Object.entries(raw).map(([old, to]) => {
    const url = resolve_link_url(to)
    const from = old.replace(/^\/+|\/+$/g, '')
    if (!from || !url || from.split('/').some(part => !/^[\w-][\w.-]*$/.test(part))) throw new Error(`mndsite.yaml: 'moved' leads from a path of this site to a page, not from '${old}' to '${to}'`)
    return [from, url.startsWith('/') ? url.replace(/(.)\/$/, '$1') : url]
  })
}


const PROFILE_ICONS = ['mail', 'phone', 'github', 'linkedin', 'instagram', 'facebook', 'youtube', 'link']

function resolve_profile(raw) {
  /** `profile`: `{ picture, name, text, email, links, groups, pages }`, all optional. `pages` are folders and pages of the site, and
   *  `groups` lists of links under a title. Each link is a `{ title, url, icon }`, its icon one of ours, told from the address where
   *  none is given, or a picture's own address. */
  if (raw == null || raw === false) return null
  const keys = ['picture', 'name', 'text', 'email', 'links', 'groups', 'pages']
  const odd = typeof raw !== 'object' || Array.isArray(raw) ? raw : Object.keys(raw).find(key => !keys.includes(key))
  if (odd !== undefined) throw new Error(`mndsite.yaml: 'profile' takes ${keys.join(', ')}, not '${odd}'`)
  const email = optional(raw.email)
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("mndsite.yaml: 'profile.email' must be an email address")
  const links_of = (list, key) => (list ?? []).map((link, i) => {
    const title = optional(link?.title)
    const url = /^(mailto|tel):\S+$/.test(link?.url) ? link.url : resolve_link_url(link?.url)
    const icon = link?.icon ?? PROFILE_ICONS.find(name => url.includes(`${name}.com`)) ?? (url.startsWith('tel:') ? 'phone' : 'link')
    if (!title || !url || !(PROFILE_ICONS.includes(icon) || resolve_link_url(icon))) throw new Error(`mndsite.yaml: '${key}[${i}]' needs a title and a url, and an icon of ${PROFILE_ICONS.join(', ')}, or a picture's address`)
    return { title, url, icon }
  })
  const links = links_of(raw.links, 'profile.links')
  const groups = (raw.groups ?? []).map((group, i) => {
    const title = optional(group?.title)
    const url = group?.url == null ? '' : resolve_link_url(group.url)
    if (!title || !group.links?.length || (group.url != null && !url)) throw new Error(`mndsite.yaml: 'profile.groups[${i}]' needs a title and its links, and may have a url`)
    return { title, ...(url && { url }), links: links_of(group.links, `profile.groups[${i}].links`) }
  })
  const picture = optional(raw.picture)
  if (picture && !/^(\/(?!\/)|https?:\/\/)/.test(picture)) throw new Error("mndsite.yaml: 'profile.picture' must be a path of the site, such as /assets/me.jpg, or a web address")
  const pages = [raw.pages ?? []].flat().map(place => String(place).replace(/^\/+|\/+$/g, ''))
  return { picture, name: optional(raw.name), text: optional(raw.text), email, links, groups, pages }
}


function resolve_credit(raw) {
  /** `credit`: MndSite's own link, none, or a link of the site's in its place. */
  if (!raw || typeof raw !== 'object') return as_bool('credit', raw, DEFAULTS.credit) && CREDIT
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
  if (Array.isArray(cfg.navbar)) cfg.navbar = cfg.navbar.filter(item => item !== 'browse').map(item => item === 'feed' ? 'posts' : item)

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

  for (const key of ['brand', 'description', 'repo_url', 'footer', 'components', 'assets', 'styles']) {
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
  // Before 2027 they were under `feed`
  cfg.posts = resolve_posts(raw.posts ?? raw.feed)
  cfg.network = resolve_network(raw.network)
  cfg.cards = resolve_cards(raw.cards, dir)
  cfg.search = resolve_search(raw.search, cfg.network)
  cfg.credit = resolve_credit(raw.credit)
  cfg.hub = resolve_hub(raw.hub)
  cfg.mirrors = resolve_mirrors(raw.mirrors)
  cfg.moved = resolve_moved(raw.moved)
  cfg.profile = resolve_profile(raw.profile)
  if (cfg.cards?.explorer) cfg.cards.explorer = mirrored(cfg.cards.explorer, cfg.mirrors)
  if (cfg.credit) cfg.credit = { ...cfg.credit, url: mirrored(cfg.credit.url, cfg.mirrors) }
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
  // Folders of the sidebar that start closed
  cfg.nav_closed = [cfg.nav_closed ?? []].flat()
  if (cfg.nav_closed.some(folder => typeof folder !== 'string')) throw new Error("mndsite.yaml: 'nav_closed' must be a list of folders, such as [posts, guide/advanced]")

  cfg.content = path.resolve(dir, cfg.content)
  cfg.output  = path.resolve(dir, cfg.output)
  if (cfg.components) cfg.components = path.resolve(dir, cfg.components)
  if (cfg.assets)     cfg.assets     = path.resolve(dir, cfg.assets)
  if (cfg.styles) {
    cfg.styles = path.resolve(dir, cfg.styles)
    if (!fs.statSync(cfg.styles, { throwIfNoEntry: false })?.isDirectory()) throw new Error(`mndsite.yaml: 'styles' must be a folder of the site's stylesheets, and there is none at ${raw.styles}`)
  }
  if (content) cfg.content = path.resolve(content)
  if (output)  cfg.output  = path.resolve(output)

  return cfg
}


function write_site_config(config, dest_dir) {
  const dir  = dest_dir || path.join(__dirname, '..')
  const keys = [
    'title', 'brand', 'icon', 'icon_mono', 'repo_url', 'posts', 'network', 'search', 'landing_page', 'rss',
    'description', 'footer', 'credit', 'hub', 'profile',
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
  load_config, mirrored, write_site_config, unset, DEFAULT_CONFIG_PATH, DEFAULTS, FACET_COLORS, FACET_DEFAULTS,
}
