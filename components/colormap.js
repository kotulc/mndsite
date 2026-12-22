/**
 * The site's colormap (`theme.colormap`, the suite's format): the colour a page or a label takes
 * from the first rule matching it, and the legend naming the rules in use. Without a colormap,
 * nothing is coloured here and pages keep their folder's identity hue.
 */
import { legend, resolve, tag } from 'mndmap/colormap'
import siteConfig from '../site.config'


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


export function legend_rows(hits) {
  /** The legend for the rules `hits` used, in the colormap's order, each named. */
  return map ? legend(map, hits.filter(Boolean).map(hit => hit.rule)).map(row => ({ name: row.name, css: paint_css(row) })) : []
}
