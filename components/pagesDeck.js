/** Pages as a deck: first the pages themselves, then each page as its sections, with a link to read it. */
import { read } from 'mndmap'

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''
const MOST = 9
let index = null


export function sections_index() {
  /** Every page's sections by its url (`public/stacks.json`), loaded once; none when it is missing. */
  index ??= fetch(`${BASE}/stacks.json`).then(r => r.ok ? r.json() : {}).catch(() => { index = null; return {} })
  return index
}


export function pages_deck(pages, title, text, sections = {}) {
  /** Many pages or sections take several slides. */
  const slides = (name, line, nodes, more) => Array.from({ length: Math.ceil(nodes.length / MOST) }, (_, i) =>
    ({ title: name, text: line, layout: 'grid', ...more, nodes: nodes.slice(i * MOST, (i + 1) * MOST) }))
  const node = (id, label, body) => ({ id, label, ...(body && { body }) })
  return read(JSON.stringify({ title, slides: [
    ...slides(title, text || '', pages.map((p, i) => node(`p${i}`, p.title, p.text))),
    ...pages.flatMap((p, i) => slides(p.title, p.text || '',
      (sections[p.url.replace(/\/$/, '') || '/'] ?? []).map((s, n) => node(`p${i}s${n}`, s.title, s.text)),
      { link: { title: 'Read the page', url: BASE + p.url } })),
  ] }))
}
