/** A listing's labels as chips to press; which of the rows shown carry one is told when it is pointed at. Several narrow
 *  the list together; one that would leave the list as it is, or empty, is not offered. */
import { useState } from 'react'
import { useSiteSearch } from './SiteSearch'
import { chip_look } from './colormap'
import { label_counts, label_group, used_on } from './labels'

// How many are shown until the rest are asked for, and how few are not worth asking for
const BRIEF = 12
const FEW = 3


export function has_labels(rows, labels = []) {
  /** Whether a list has labels that tell its rows apart, or is held by one. */
  return labels.length > 0 || label_counts(rows).some(l => l.count < rows.length)
}


export default function LabelRow({ rows, shown, labels, toggle }) {
  const [all, setAll] = useState(false)
  const search = useSiteSearch()
  const counts = new Map(label_counts(shown).map(l => [l.key, l]))
  const held = new Set(labels.map(l => l.key))
  // Ordered by the whole list, so chips keep their places as it narrows
  const useful = [
    ...labels.filter(l => !rows.some(row => row.keys.has(l.key))),
    ...label_counts(rows).filter(l => held.has(l.key) || counts.get(l.key)?.count < shown.length),
  ]
  // With none left to press, a row that had some stays, so the list under it keeps its place
  if (!useful.length && !has_labels(rows)) return null
  const long = useful.length > BRIEF + FEW
  const brief = all || !long ? useful : useful.filter((l, i) => i < BRIEF || held.has(l.key))

  return <div className="label-row" role="group" aria-label="Filter by tag" onPointerEnter={search?.tags.ask}>
    {brief.map(({ key, facet, term }) => {
      const look = chip_look(facet, term)
      return <button key={key} type="button" aria-pressed={held.has(key)} title={counts.has(key) ? used_on(counts.get(key), search) : undefined}
        className={`mnd-chip chip chip-${label_group(facet)}${look.className}`}
        style={look.style} onClick={() => toggle({ key, facet, term })}>
        {term}{held.has(key) && <span aria-hidden="true">×</span>}
      </button>
    })}
    {long && <button type="button" className="label-more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Fewer' : `${useful.length - brief.length} more`}</button>}
  </div>
}


export function Held({ name, drop }) {
  /** What holds a listing narrow, over it: pressed, it lets go. */
  return <button type="button" className="mnd-chip chip" aria-label={`Stop filtering by ${name}`} onClick={drop}>{name}<span aria-hidden="true">×</span></button>
}
