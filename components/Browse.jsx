/** The Pages listing: every page in the sidebar's order, narrowed in place by the search box, in the Feed's own layout. A search
 *  of all sites is site by site, the best of each; the tree beside it (`feed/feedTree`) and the rest of a group keep to one. */
import Link from 'next/link'
import siteConfig from '../site.config'
import { FacetChip, FeedCard } from './feed/FeedCard'
import { field_label } from './facets'
import { Held } from './LabelRow'
import { KINDS, matched, pages, shown_phrase } from './pageSearch'
import { SiteMark } from './SiteIcon'
import { useSiteSearch } from './SiteSearch'
import useResults, { folder_of } from './useResults'
import { highlight, searchHighlights, sectionSearchLabel } from './searchExcerpt'

// How many of each site are shown where there are several, and how many more are worth a link
const BEST = 4
const REST = 2

const counted = n => `${n} page${n === 1 ? '' : 's'}`
const total = groups => groups.reduce((n, { rows }) => n + rows.length, 0)


function Result({ row, term, body, highlights }) {
  const { page, chips, site } = row
  const phrase = shown_phrase(row, term, body)
  const { card, said } = site ? { said: page.desc } : matched(row, term, body)
  const mark = value => highlight(value, highlights)
  const path = !site && phrase?.test(page.url) && !phrase.test(page.name) &&
    !(said && phrase.test(said)) && !chips.some(chip => phrase.test(chip.term))
  const where = [folder_of(row) || (site?.title ?? siteConfig.title), card && mark(sectionSearchLabel(card)), path && mark(page.url)].filter(Boolean)
  return <li className="browse-result">
    <FeedCard href={card ? { pathname: page.url, hash: card.id } : page.url} title={page.name} name={mark(page.name)}
      meta={<>
        {where.map((part, i) => <span key={i} className="mnd-feed-site">{part}</span>)}
        {page.published && <time className="mnd-feed-publication" dateTime={page.published}>{page.published}</time>}
      </>}
      preview={said && mark(said)}
      tags={chips.length > 0 && <span className="mnd-feed-tags">{chips.map(chip =>
        <FacetChip key={`${chip.facet}:${chip.term}`} facet={{ name: chip.facet, label: field_label(chip.group), value: chip.term }}>{mark(chip.term)}</FacetChip>)}</span>} />
  </li>
}


export default function Browse() {
  const { term, content, network, update } = useSiteSearch()
  const { groups, shown, kind, section, site, everywhere, link } = useResults()
  const highlights = searchHighlights(term)
  const waiting = !!term && content === null
  const apart = shown.length > 1
  // This site's own never wait for the others
  const others = !everywhere ? '' : network.failed ? 'other sites can’t be searched right now' :
    network.late ? 'other sites are slow to answer' : network.waiting ? 'searching other sites…' :
    groups.some(({ own }) => !own) ? apart && `${shown.length} sites` : !kind && 'none from other sites'

  return <section aria-label="Pages" className="published-feed">
    <div className="feed-head">
      <span role="status" className="feed-count">{[waiting ? 'Searching…' : counted(total(shown)), others].filter(Boolean).join(' · ')}</span>
      {kind && <Held name={KINDS[kind]} drop={() => update({ media: '' })} />}
      {section && <Held name={section} drop={() => update({ section: '' })} />}
    </div>
    {term && content === false && <p className="feed-empty">Page content is unavailable. Results use page details and labels.</p>}
    {!shown.length && !waiting && <p className="feed-empty">{pages.length ? 'No matching pages.' : 'No published pages yet.'}</p>}
    {shown.map(({ name, own, icon, rows }) => {
      const best = apart && rows.length >= BEST + REST ? rows.slice(0, BEST) : rows
      return <section key={name} className="browse-site" aria-label={name}>
        {(apart || !own && !site) && <h2><SiteMark own={own} icon={icon} name={name} />{name}<span className="mnd-count">{rows.length}</span></h2>}
        <ul className="mnd-feed browse-results">
          {best.map(row => <Result key={row.url} row={row} term={term} body={content?.[row.url]} highlights={highlights} />)}
        </ul>
        {best.length < rows.length && <Link href={link(name)} className="browse-more">{rows.length - best.length} more from {name}</Link>}
      </section>
    })}
  </section>
}
