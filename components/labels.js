/** Labels as filters: how an address and the search box name them, and which are worth offering.
 *  A tag is named by itself (`?tag=guide`), another facet's label with its facet (`?tag=status:stable`). */
import siteConfig from '../site.config'
import { normalize_tags } from './feed/card-meta.mjs'
import { facet_keys, field_label } from './facets'

const FACETS = siteConfig.frontmatter?.facets || {}


export function label(facet, term) {
  return { facet, term, key: facet === 'tags' ? term : `${facet}:${term}` }
}


export function label_group(facet) {
  /** The frontmatter key a facet's chips are coloured by. */
  return facet_keys(FACETS[facet])[0] || facet
}


function read_label(text) {
  const at = text.indexOf(':')
  const facet = text.slice(0, Math.max(0, at))
  if (facet && facet !== 'tags' && FACETS[facet]) return label(facet, text.slice(at + 1))
  const [term] = normalize_tags([text])
  return term ? label('tags', term) : null
}


export function query_labels(query) {
  /** The labels an address filters by; an older one names a single label by `facet` and `tag`. */
  const facet = typeof query.facet === 'string' && query.facet !== 'tags' && query.facet
  const found = [query.tag].flat().filter(Boolean).map(text => facet ? label(facet, text) : read_label(text)).filter(Boolean)
  return [...new Map(found.map(l => [l.key, l])).values()]
}


export function labelled(chips) {
  /** A row's labels, and their keys to filter by. */
  const labels = chips.map(({ facet, term }) => label(facet, term))
  return { labels, keys: new Set(labels.map(l => l.key)) }
}


export function label_counts(rows) {
  /** Every label in `rows` with how many carry it and their names, most first. */
  const counts = new Map()
  for (const row of rows) for (const l of row.labels) {
    if (!counts.has(l.key)) counts.set(l.key, { ...l, count: 0, on: [] })
    const had = counts.get(l.key)
    had.count += 1
    if (row.name && !had.on.includes(row.name)) had.on.push(row.name)
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.term.localeCompare(b.term, undefined, { numeric: true }))
}


// How many pages a chip names on a site, and how many sites
const FEW = 5
const SITES = 5

function named(pages, count = pages.length) {
  const more = count - FEW
  return pages.slice(0, FEW).join(', ') + (more > 0 ? ` and ${more} more` : '')
}

export function used_on({ facet, term, on = [] }, search) {
  /** What a chip says when pointed at: the pages with its label, and with search on all sites, whose they are. */
  const others = (search?.tags?.of(term) ?? []).slice(0, SITES)
  return [`${field_label(label_group(facet))}: ${term}`,
    ...(on.length ? [`${search?.global?.on ? `${siteConfig.title}: ` : ''}${named(on)}`] : []),
    ...others.map(site => `${site.title}: ${named(site.pages, site.count)}`)].join('\n')
}


export function read_text(text) {
  /** What is typed: the words searched for, and a label being named after `#`, which searches nothing yet. */
  const named = /(^|\s)#([^#]*)$/.exec(text)
  return named ? { term: text.slice(0, named.index).trim(), naming: named[2].trim().toLowerCase() } : { term: text.trim() }
}


function named_by(counts, words) {
  /** The labels `words` could mean: those starting with them, then with a word that does, then holding them. */
  const place = ({ term }) => {
    const name = term.toLowerCase()
    if (name.startsWith(words)) return 0
    if (name.split(/[\s/_-]+/).some(part => part.startsWith(words))) return 1
    return words.length > 2 && name.includes(words) ? 2 : 3
  }
  return counts.map(l => ({ l, at: place(l) })).filter(({ at }) => at < 3).sort((a, b) => a.at - b.at).map(({ l }) => l)
}


export function offered(text, held, find) {
  /** Labels to offer for what is typed, and the text left once one is taken. `find(term)` gives the
   *  rows found so far, so each label offered leads somewhere. */
  const { term, naming } = read_text(text)
  const at = rest => ({ rest, counts: label_counts(find(rest)).filter(l => !held.some(h => h.key === l.key)) })
  if (naming !== undefined || !term) {
    const { rest, counts } = at(term)
    return { rest, offers: naming ? named_by(counts, naming) : counts }
  }
  const words = term.toLowerCase()
  const whole = at('')
  const offers = named_by(whole.counts, words)
  if (offers.length || !/\s/.test(words)) return { rest: '', offers }
  const last = words.split(/\s+/).at(-1)
  const { rest, counts } = at(term.slice(0, -last.length).trim())
  return { rest, offers: last.length > 1 ? named_by(counts, last) : [] }
}
