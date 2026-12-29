/**
 * The site's colormap (`theme.colormap`, the suite's format): the colour a page or a label takes
 * from the first rule matching it, and the legend naming the rules in use. Without a colormap,
 * nothing is coloured here and pages keep their folder's identity hue.
 */
import { resolve, tag } from 'mndmap/colormap'
import siteConfig from '../site.config'
import siteMeta from '../public/site-meta.json'
import { group_chips } from './facets'


const map = siteConfig.colormap?.map

// The facet whose labels the colormap reads (`tags` by default)
export const colormap_facet = map ? siteConfig.colormap.facet : null


export function paint_css(paint) {
  /** A rule's colour as CSS: an identity follows the theme, a hue is exact. */
  return 'colour' in paint ? `var(--mnd-id-${paint.colour})` : `oklch(.62 .12 ${paint.hue})`
}


export function rule_of({ labels = [], folder } = {}) {
  /** The rule a page takes from its labels (of the colormap's facet) or its folder; null for none. */
  return map ? resolve(map, { tags: labels.map(value => tag(String(value))), folder }) : null
}


export function label_colour(facet, term) {
  /** The colour one label wears as a chip: only the colormap's facet, by its own rule. */
  if (!map || map.by !== 'tag' || facet !== colormap_facet) return undefined
  const hit = rule_of({ labels: [term] })
  return hit ? paint_css(hit.paint) : undefined
}


// Tints of the accent a chip may take, lightest first, as shares of it; and the count that takes
// the strongest on a site whose labels are all rarer
const TINTS = [8, 15, 23, 32, 42]
const MANY = 8


function label_tints() {
  /** Every label on the site by how many pages have it: the more, the stronger its tint. */
  const counts = new Map()
  for (const page of siteMeta.pages || []) for (const { facet, term } of group_chips(page.facets)) {
    const key = JSON.stringify([facet, term])
    counts.set(key, (counts.get(key) || 0) + 1)
  }
  const most = Math.log(Math.max(MANY, ...counts.values()))
  return new Map([...counts].map(([key, n]) => [key, TINTS[Math.round(Math.log(n) / most * (TINTS.length - 1))]]))
}

const tints = label_tints()


export function chip_look(facet, term) {
  /** How one label's chip is coloured: in the colormap's colour for it, else the accent, the stronger the more
   *  the site uses it; as its facet for a label no page has. */
  const colour = label_colour(facet, term)
  const tint = tints.get(JSON.stringify([facet, term]))
  if (colour) return { className: ' chip-mapped', style: { '--chip-map': colour, ...(tint !== undefined && { '--chip-tint': `${tint}%` }) } }
  return tint === undefined ? { className: '', style: undefined } : { className: ' chip-tint', style: { '--chip-tint': `${tint}%` } }
}
