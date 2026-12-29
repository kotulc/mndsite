/** The Pages listing: every page by folder, each as the feed shows a post, narrowed in place by the search box and by labels. */
import { useMemo } from 'react'
import siteConfig from '../site.config'
import { route_label } from './Breadcrumbs'
import LabelRow from './LabelRow'
import { FacetChip, FeedCard } from './feed/FeedCard'
import { field_label } from './facets'
import { found, pages, shown_phrase } from './pageSearch'
import { useSiteSearch } from './SiteSearch'
import { GlobalResults } from './GlobalSearch'
import { highlight, pageSearchMatch, searchHighlights, sectionSearchLabel } from './searchExcerpt'


function counted(n, word) {
  return `${n} ${word}${n === 1 ? '' : 's'}`
}


const HOLDS = new Set(pages.map(({ url }) => url.slice(0, url.lastIndexOf('/')) || '/'))
/** The folder a page is in; a folder's index is in it. */
const folder_of = url => HOLDS.has(url) ? url : url.slice(0, url.lastIndexOf('/')) || '/'


function by_folder(rows) {
  /** Rows under the folder each is in, folders in the sidebar's order. */
  const folders = new Map()
  for (const row of rows) {
    const at = folder_of(row.url)
    if (!folders.has(at)) folders.set(at, [])
    folders.get(at).push(row)
  }
  return [...folders].sort(([a], [b]) => (b === '/') - (a === '/'))
}


function folder_name(at) {
  if (at === '/') return siteConfig.title
  const parts = at.slice(1).split('/')
  return parts.map((slug, i) => route_label('/' + parts.slice(0, i + 1).join('/'), slug)).join(' / ')
}


function SearchResult({ page, chips, body, phrase, highlights }) {
  const match = pageSearchMatch(body, phrase)
  let excerpt = page.desc || page.excerpt
  if (match?.card || (phrase && !(page.desc && phrase.test(page.desc)))) {
    if (match) excerpt = match.excerpt
    else if (page.excerpt && phrase.test(page.excerpt)) excerpt = page.excerpt
  }

  const showPath = phrase?.test(page.url) && !phrase.test(page.name) &&
    !(excerpt && phrase.test(excerpt)) && !chips.some(chip => phrase.test(chip.term))
  const renderLabel = value => highlight(value, highlights)
  return <li className="browse-result">
    <FeedCard href={match?.card ? { pathname: page.url, hash: match.card.id } : page.url} title={page.name} name={renderLabel(page.name)}
      meta={<>
        <span className="mnd-feed-site">{folder_name(folder_of(page.url))}</span>
        {match?.card && <span className="mnd-feed-site">{renderLabel(sectionSearchLabel(match.card))}</span>}
        {showPath && <span className="mnd-feed-site">{renderLabel(page.url)}</span>}
      </>}
      preview={excerpt && renderLabel(excerpt)}
      tags={chips.length > 0 && <span className="mnd-feed-tags">{chips.map(chip =>
        <FacetChip key={`${chip.facet}:${chip.term}`} facet={{ name: chip.facet, label: field_label(chip.group), value: chip.term }}>{renderLabel(chip.term)}</FacetChip>)}</span>} />
  </li>
}


export default function Browse() {
  const { term, labels, toggle, content, global, network } = useSiteSearch()
  const searching = !!term
  const matches = useMemo(() => found(pages, { labels, term, content, ranked: true }), [labels, term, content])
  const highlights = searchHighlights(term)
  const list = rows => <ul className="mnd-feed browse-results">
    {rows.map(row => <SearchResult key={row.url} page={row.page} chips={row.chips} body={content?.[row.url]}
      phrase={shown_phrase(row, term, content?.[row.url])} highlights={highlights} />)}
  </ul>

  // All sites: other sites' results over this site's, which never wait for them
  const all = searching && global.on
  const others = all && network.results?.length ? network.results : null
  const count = searching && content === null ? 'Searching…' : counted(matches.length, 'page')
  const beyond = !all ? '' : network.failed ? 'other sites can’t be searched right now' :
    network.late ? 'other sites are slow to answer' : network.waiting ? 'searching other sites…' :
    others ? `${others.length} from other sites` : 'none from other sites'

  return <section aria-label="Pages" className="browse">
    <LabelRow rows={pages} shown={matches} labels={labels} toggle={toggle} />
    <div className="browse-count">
      <span role="status" className="feed-count">{[count, beyond].filter(Boolean).join(' · ')}</span>
    </div>
    {searching && content === false && <p className="feed-empty">Page content is unavailable. Results use page details and labels.</p>}
    {others && <>
      <h2 className="search-group">Other sites</h2>
      <GlobalResults key={term} results={others} highlights={highlights} />
      <h2 className="search-group">This site</h2>
    </>}
    {!matches.length && (!searching || content !== null) &&
      <p className="feed-empty">{pages.length ? 'No matching pages.' : 'No published pages yet.'}</p>}
    {searching ? list(matches) : by_folder(matches).map(([at, rows]) => <section key={at} className="browse-folder">
      <h2>{folder_name(at)}</h2>
      {list(rows)}
    </section>)}
  </section>
}
