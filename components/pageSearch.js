/** Finding pages (or posts) by their labels and words, for the search box's panel and the listings. */
import siteMeta from '../public/site-meta.json'
import { group_chips } from './facets'
import { labelled } from './labels'
import { pageSearchText, searchPhrase } from './searchExcerpt'


/** Every published page, as the sidebar orders them. */
export const pages = siteMeta.pages.map(page => {
  const chips = group_chips(page.facets)
  return {
    page, chips, name: page.name, url: page.url, ...labelled(chips),
    searchable: [page.name, page.url, page.desc, page.excerpt, ...chips.map(chip => chip.term)].filter(Boolean).join(' '),
  }
})


function body_of(entry) {
  return [pageSearchText(entry), ...(entry?.cards || []).map(card => card.text)].join('\n')
}


function rank(row, term, content) {
  /** How well a row answers `term`, best first from 0; -1 when it does not. The words as typed
   *  come before the same words apart. */
  const phrase = searchPhrase(term)
  const at = row.name.toLowerCase().indexOf(term.toLowerCase())
  if (at >= 0) return at ? 1 : 0
  const words = term.split(/\s+/).map(searchPhrase)
  if (words.every(word => word.test(row.name))) return 2
  if (row.labels.some(label => phrase.test(label.term))) return 3
  if (phrase.test(row.searchable)) return 4
  const body = body_of(content?.[row.url])
  if (phrase.test(body)) return 5
  return words.length > 1 && words.every(word => word.test(row.searchable) || word.test(body)) ? 6 : -1
}


export function found(rows, { labels = [], term = '', content, ranked = false }) {
  /** The rows carrying every one of `labels` and answering `term`, in their own order unless `ranked`. */
  const held = rows.filter(row => labels.every(label => row.keys.has(label.key)))
  if (!term) return held
  const scored = held.map(row => ({ row, score: rank(row, term, content) })).filter(({ score }) => score >= 0)
  if (ranked) scored.sort((a, b) => a.score - b.score)
  return scored.map(({ row }) => row)
}


export function shown_phrase(row, term, entry) {
  /** What to show a row's match by: the words as typed, else the longest of them. */
  if (!term) return null
  const phrase = searchPhrase(term)
  if (phrase.test(row.searchable) || phrase.test(body_of(entry))) return phrase
  return searchPhrase(term.split(/\s+/).sort((a, b) => b.length - a.length)[0])
}
