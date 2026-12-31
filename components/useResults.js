/** What a search finds, site by site: this site's pages, then while search covers all sites, the others' answers, or before anything is typed all their pages. The box's
 *  panel, the Pages listing, the tree beside it and the sidebar's block all read it here. The site, the section of it and
 *  the kind of page the listing keeps to are in the address (`?site=`, `?section=`, `?media=`). */
import { useMemo } from 'react'
import { useRouter } from 'next/router'
import siteConfig from '../site.config'
import siteMeta from '../public/site-meta.json'
import { route_label } from './Breadcrumbs'
import { labelled } from './labels'
import { chips_of, found, KINDS, kinds_in, pages } from './pageSearch'
import { useSiteSearch } from './SiteSearch'
import { single } from './useListingSearch'

const text = value => typeof value === 'string' ? value : ''
const titled = slug => slug.replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase())

const HOLDS = new Set(pages.map(({ url }) => url.slice(0, url.lastIndexOf('/')) || '/'))


export function folder_of(row) {
  /** The names of the folders a page is in, from its address; a folder's index is in it. */
  if (row.site) {
    if (!row.url.startsWith(row.site.url)) return ''
    return row.url.slice(row.site.url.length).split(/[?#]/)[0].split('/').filter(Boolean).slice(0, -1).map(titled).join(' / ')
  }
  const at = HOLDS.has(row.url) ? row.url : row.url.slice(0, row.url.lastIndexOf('/'))
  const parts = at.split('/').filter(Boolean)
  return parts.map((slug, i) => route_label('/' + parts.slice(0, i + 1).join('/'), slug)).join(' / ')
}


/** The first folder a page is in: the same one on every site laid out alike. */
const section_of = row => folder_of(row).split(' / ')[0]
const same = (a, b) => a.toLowerCase() === b.toLowerCase()


function row_of(result) {
  /** Another site's answer as a row beside this site's own. */
  const chips = chips_of(result.tags)
  return { page: { url: result.url, name: result.title, desc: text(result.summary), published: text(result.date) },
    name: result.title, url: result.url, chips, shows: kinds_in(result.shows, result.date), ...labelled(chips), site: result.site }
}


export default function useResults() {
  /** `groups`: each site with what was found on it, this one first, then in the order of their best answers, or by name before anything is typed; `shown`: those the
   *  address asks for; `kinds`: what their pages hold, and with one site alone `sections`: its folders, each a list of
   *  `[key, name, count]`, the first for all of them; `link(site)`: the listing kept to one site, or to none. */
  const { term, labels, content, network, onListing } = useSiteSearch()
  const { query } = useRouter()
  const { results, covers: everywhere = false } = network
  const others = useMemo(() => everywhere ? (results ?? []).map(row_of) : [], [everywhere, results])
  const own = useMemo(() => found(pages, { labels, term, content, ranked: true }), [labels, term, content])
  const all = useMemo(() => {
    const sites = new Map(own.length ? [[siteConfig.title, { name: siteConfig.title, own: true, rows: own }]] : [])
    for (const row of found(others, { labels })) {
      const { title, icon } = row.site
      const web = /^https?:\/\//i.test(text(icon))
      if (!sites.has(title)) sites.set(title, { name: title, ...(web && { icon }), rows: [] })
      sites.get(title).rows.push(row)
    }
    const listed = [...sites.values()]
    return term ? listed : listed.sort((a, b) => !!b.own - !!a.own || a.name.localeCompare(b.name))
  }, [own, others, labels, term])

  const asked = single(query.site)
  const [wanted, media] = onListing ? [single(query.section), single(query.media)] : ['', '']
  const narrowed = useMemo(() => {
    // A site, a section or a kind that has none of what is searched for holds nothing back
    const one = all.find(({ name }) => name === asked) ?? (everywhere ? null : all[0])
    const rows = one?.rows ?? all.flatMap(group => group.rows)
    const kind = rows.some(row => row.shows.includes(media)) ? media : ''
    const section = one && one.rows.map(section_of).find(name => name && same(name, wanted)) || ''
    const in_kind = row => !kind || row.shows.includes(kind)
    const in_section = row => !section || same(section_of(row), section)
    const count = names => {
      const counts = new Map()
      for (const name of names) if (name) {
        const key = [...counts.keys()].find(k => same(k, name)) ?? name
        counts.set(key, (counts.get(key) ?? 0) + 1)
      }
      return counts
    }
    /** The choices, each with how many it would leave; the one held stays, even of none. */
    const choices = (rows, counts, held, title = name => name) => {
      if (held && !counts.has(held)) counts.set(held, 0)
      return held || [...counts.values()].some(n => n < rows.length) ? [['', 'Everything', rows.length], ...[...counts].map(([name, n]) => [name, title(name), n])] : []
    }
    const [for_kinds, for_sections] = [rows.filter(in_section), rows.filter(in_kind)]
    const had = count(for_kinds.flatMap(row => row.shows))
    const kinds = choices(for_kinds, new Map(Object.keys(KINDS).filter(k => k === kind || had.has(k)).map(k => [k, had.get(k) ?? 0])), kind, k => KINDS[k])
    const sections = one ? choices(for_sections, count(for_sections.map(section_of)), section) : []
    const groups = all.map(group => ({ ...group, rows: group.rows.filter(in_kind) })).filter(({ rows }) => rows.length)
    const kept = one && { ...one, rows: one.rows.filter(row => in_kind(row) && in_section(row)) }
    return { groups, shown: !kept ? groups : kept.rows.length ? [kept] : [], kinds, kind, sections, section, site: one?.name === asked ? asked : '' }
  }, [all, everywhere, asked, wanted, media])
  // A section is one site's own, so another is opened whole
  const link = site => {
    const { kind } = narrowed
    const words = new URLSearchParams([...(term ? [['q', term]] : []), ...labels.map(l => ['tag', l.key]), ...(kind ? [['media', kind]] : []), ...(site ? [['site', site]] : [])])
    return `${siteMeta.browse === '/' ? '' : siteMeta.browse}/${words.size ? `?${words}` : ''}`
  }
  return { rows: [...pages, ...others], ...narrowed, everywhere, searched: !!term || labels.length > 0 || everywhere, link }
}
