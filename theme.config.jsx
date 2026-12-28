import Link from 'next/link'
import { useRouter } from 'next/router'
import Breadcrumbs from './components/Breadcrumbs'
import CardsView from './components/CardsView'
import PageHeader from './components/PageHeader'
import TagList from './components/TagList'
import PageContents, { TocExtra, TocHeading, TocTitle } from './components/PageContents'
import { SiteFooterLayout } from './components/SiteFooter'
import SiteIcon from './components/SiteIcon'
import GitHubLink from './components/GitHubLink'
import FeedLink, { FeedSubscription } from './components/FeedLink'
import ThemeToggle from './components/ThemeToggle'
import { Navbar, useConfig } from 'nextra-theme-docs'
import IconLink from './components/IconLink'
import NavbarLink from './components/NavbarLink'
import Ribbon, { ribbon_links } from './components/Ribbon'
import NavbarSearch from './components/SiteSearch'
import { group_chips, header_field_keys } from './components/facets'
import { PageHeading } from './components/PageChrome'
import { useSection } from './components/SectionContext'
import siteConfig from './site.config'
import { token_css } from './scripts/theme'
import siteMeta from './public/site-meta.json'
import topLevel from './pages/_meta.json'


function strip_trailing_slash(path) {
  return path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path
}

// Flat site-meta.json → url → page index
const PAGE_INDEX = Object.fromEntries(
  (siteMeta.pages || []).map(p => [strip_trailing_slash(p.url), p])
)


function use_page_meta() {
  /** Page record for the current route from public/site-meta.json. */
  const { route } = useRouter()
  return PAGE_INDEX[strip_trailing_slash(route)] || PAGE_INDEX[route] || {}
}


function PageMeta() {
  /** Metadata under the page title, driven by display.header: date and reading time in
   *  the metrics line, then facet chips, both in listed order. */
  const meta = use_page_meta()
  const header = siteConfig.display.header
  const chips = group_chips(meta.facets, header_field_keys(header))

  return (
    <>
      <TagList tags={chips} />
      <PageHeader
        date={header.includes('date') ? meta.published : ''}
        reading_time={header.includes('reading_time') ? (meta.metrics || {}).reading_time : null}
        order={header}
      />
    </>
  )
}


function bg_rules(selector, value) {
  /** Custom navbar/footer colors only — primary/background/none live in global.css. */
  if (!value || value === 'primary' || value === 'background' || value === 'none') return ''
  return `${selector}{background-color:${value}!important}`
}


function chip_rules(groups) {
  /** One chip color pair per frontmatter field key, from its facet hue. */
  const pair = (name, hue) =>
    `.chip-${name}{background:hsl(${hue} 70% 92%);color:hsl(${hue} 55% 32%)}` +
    `:is(html[class~="dark"]) .chip-${name}` +
    `{background:hsl(${hue} 35% 22%);color:hsl(${hue} 70% 75%)}`

  const rules = []
  for (const spec of Object.values(groups || {})) {
    for (const key of spec.key || []) rules.push(pair(key, spec.hue))
  }
  return rules.join('')
}


const RIBBON = ribbon_links(siteConfig.display.ribbon, topLevel, siteMeta.pages || [])

const TOC_HAS_SECTIONS = siteConfig.display.toc.includes('sections')

// Browse Pages opens the cards view when it is on, else the Browse page
const BrowseLink = siteConfig.cards_view ? CardsView : Link


const THEME_CSS = [
  token_css(siteConfig.theme.tokens),
  siteConfig.theme.font_stack && `:root{--mnd-font:${siteConfig.theme.font_stack}}`,
  bg_rules('.nextra-nav-container-blur', siteConfig.theme.navbar),
  bg_rules('footer', siteConfig.theme.footer),
  chip_rules(siteConfig.frontmatter.facets),
].filter(Boolean).join('')


function PageTitle({ children, 'data-page-file': sourceFile }) {
  const { filePath, landing } = useSection()
  const heading = <PageHeading>{children}</PageHeading>
  if (landing) return heading
  const render_header = toggle => (
    <>
      <Breadcrumbs heading={children} />
      <div className="page-title-row">
        {toggle ? <div className="page-title-heading">{heading}{toggle}</div> : heading}
        <FeedSubscription />
      </div>
      <PageMeta />
    </>
  )

  if (!sourceFile || sourceFile !== filePath) return render_header()
  return <PageContents order={siteConfig.display.toc} render_header={render_header} />
}


function PageContentsWithoutTitle({ 'data-page-file': sourceFile }) {
  const { filePath, landing } = useSection()
  if (landing) return null
  // An imported MDX fragment shares the page's components and context.
  if (sourceFile !== filePath) return null
  return <PageContents order={siteConfig.display.toc} render_header={toggle => toggle} />
}


function NavbarWithRibbon(props) {
  const { frontMatter } = useConfig()
  return <><Navbar {...props} /><Ribbon links={RIBBON} app={!!frontMatter?.app} /></>
}


export default {
  logoLink: siteConfig.landing_page || true,
  logo: (
    <span className="site-logo">
      <SiteIcon size={28} />
      <span>{siteConfig.title}</span>
    </span>
  ),
  primaryHue: siteConfig.theme.hue,
  primarySaturation: siteConfig.theme.saturation,
  darkMode: false,   // the navbar toggle is ours; Nextra's sidebar copy is never used
  search: { component: NavbarSearch },
  navbar: {
    ...(siteConfig.display.ribbon.length && { component: NavbarWithRibbon }),
    extraContent: (
      <div className="navbar-icons">
        {siteConfig.display.navbar.map(item => {
          if (item.icon) return <IconLink key={item.href} {...item} />
          if (item.href) return <NavbarLink key={item.href} {...item} />
          if (item === 'browse') return (
            <BrowseLink key={item} href={siteMeta.browse} className="mnd-tool icon-link browse-link" aria-label="Browse pages" title="Browse pages">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
                <rect x="3" y="3" width="7" height="7" rx="1.25" />
                <rect x="14" y="3" width="7" height="7" rx="1.25" />
                <rect x="3" y="14" width="7" height="7" rx="1.25" />
                <rect x="14" y="14" width="7" height="7" rx="1.25" />
              </svg>
            </BrowseLink>
          )
          if (item === 'theme') return <ThemeToggle key={item} />
          if (item === 'feed') return <FeedLink key={item} />
          if (item === 'github') return <GitHubLink key={item} />
          return null
        })}
      </div>
    ),
  },
  footer: { component: SiteFooterLayout },
  useNextSeoProps() {
    const meta = use_page_meta()
    return {
      titleTemplate: `%s – ${siteConfig.title}`,
      description: meta.desc || siteConfig.description || undefined,
    }
  },
  head: (
    <>
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      {siteConfig.description && <meta name="description" content={siteConfig.description} />}
      {THEME_CSS && <style dangerouslySetInnerHTML={{ __html: THEME_CSS }} />}
    </>
  ),
  feedback: { content: null },
  editLink: { component: null },
  // Nextra renders the section list and scroll-spy above the page metadata.
  toc: TOC_HAS_SECTIONS
    ? { title: <TocTitle />, extraContent: <TocExtra />, headingComponent: TocHeading }
    : { component: () => <PageContents order={siteConfig.display.toc} /> },
  components: {
    h1: PageTitle,
    'mnd-page-contents': PageContentsWithoutTitle,
  },
}
