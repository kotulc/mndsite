/** A listing's labels as chips to press, each with how many of the rows shown carry it. Several narrow
 *  the list together; one that would leave the list as it is, or empty, is not offered. */
import { useState } from 'react'
import { chip_look } from './colormap'
import { field_label } from './facets'
import { label_counts, label_group } from './labels'

const BRIEF = 12


export default function LabelRow({ rows, shown, labels, toggle }) {
  const [all, setAll] = useState(false)
  const counts = new Map(label_counts(shown).map(l => [l.key, l.count]))
  const held = new Set(labels.map(l => l.key))
  // Ordered by the whole list, so chips keep their places as it narrows
  const useful = [
    ...labels.filter(l => !rows.some(row => row.keys.has(l.key))),
    ...label_counts(rows).filter(l => held.has(l.key) || (counts.get(l.key) && counts.get(l.key) < shown.length)),
  ]
  // With none left to press, a row that had some stays, so the list under it keeps its place
  if (!useful.length && !label_counts(rows).some(l => l.count < rows.length)) return null
  const brief = all ? useful : useful.filter((l, i) => i < BRIEF || held.has(l.key))
  const more = useful.length - brief.length

  return <div className="label-row" role="group" aria-label="Filter by tag">
    {brief.map(({ key, facet, term }) => {
      const look = chip_look(facet, term)
      return <button key={key} type="button" aria-pressed={held.has(key)} title={`${field_label(label_group(facet))}: ${term}`}
        className={`mnd-chip chip chip-${label_group(facet)}${look.className}`}
        style={look.style} onClick={() => toggle({ key, facet, term })}>
        {term}{held.has(key) ? <span aria-hidden="true">×</span> : <small>{counts.get(key)}</small>}
      </button>
    })}
    {(more > 0 || (all && useful.length > BRIEF)) && <button type="button" className="label-more" aria-expanded={all}
      onClick={() => setAll(!all)}>{all ? 'Fewer' : `${more} more`}</button>}
  </div>
}
