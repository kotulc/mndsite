/**
 * Renders facet values as chips. Each entry is { term, group }, where group is the
 * frontmatter field key — it selects the chip color generated for that field. A chip links to the
 * pages with its label; on a listing `onPick` narrows the list in place.
 */
import siteMeta from '../public/site-meta.json'
import Chip from './Chip'
import { chip_look } from './colormap'
import { chip_label, known_field_key } from './facets'
import { label, label_counts, used_on } from './labels'
import { pages } from './pageSearch'
import { useSiteSearch } from './SiteSearch'

const COUNTS = new Map(label_counts(pages).map(l => [l.key, l]))


function chip_variant(field_key) {
  return known_field_key(field_key) ? field_key : 'custom'
}


export default function TagList({ tags = [], renderLabel, onPick }) {
  const list = Array.isArray(tags) ? tags.filter(t => t && t.term) : []
  const search = useSiteSearch()
  if (!list.length) return null
  return (
    <div className="tag-list" onPointerEnter={search?.tags.ask}>
      {list.map(t => {
        const read = chip_label(t.group, t.term, t.facet)
        const filter = read && label(read.facet, read.term)
        const text = filter?.term || t.term
        return (
          <Chip
            key={JSON.stringify([t.facet || t.group, t.term])}
            href={filter ? { pathname: siteMeta.browse, query: { tag: filter.key } } : undefined}
            onClick={filter && onPick ? event => {
              if (event.metaKey || event.ctrlKey || event.shiftKey) return
              event.preventDefault()
              onPick(filter)
            } : undefined}
            label={text}
            variant={chip_variant(t.group)}
            tooltip={used_on(COUNTS.get(filter?.key) ?? { facet: t.group, term: t.term }, search)}
            look={filter ? chip_look(filter.facet, text) : undefined}
          >
            {renderLabel?.(text)}
          </Chip>
        )
      })}
    </div>
  )
}
