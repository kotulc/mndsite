/**
 * The illustrations a landing page's section or a `visual` block can `show`, and what each is told: what it `needs` (one of
 * them), what it `takes` besides, and a check of its values. The browser draws them (`components/landing/formations.mjs`).
 */
const EDGE = /^\s*(.+?)\s*->\s*(.+?)\s*$/
const list = value => Array.isArray(value) && value.length > 0
const numbers = value => list(value) && value.every(Number.isFinite)
const whole = (value, most) => value == null || Number.isInteger(value) && value > 0 && value <= most

// What any of them takes: where a press on it leads, and what it shows, for those who can't see it
const ALWAYS = ['open', 'alt']

const VISUALS = {
  picture: { needs: ['image'], takes: [] },
  pictures: { needs: ['images'], takes: ['every'], check: ({ images }) => !list(images) && "takes 'images' as a list" },
  compare: { needs: ['before'], takes: ['after', 'names'], check: ({ after, names }) => !after ? "needs 'after', the newer picture"
    : names != null && !(list(names) && names.length === 2) && "takes 'names' as two, such as [2020, Today]" },
  pixels: { needs: ['drawing', 'image'], takes: ['across'], check: ({ across }) => !whole(across, 48) && "takes 'across' as a number of blocks, up to 48" },
  network: { needs: ['layers'], takes: ['names'], check: ({ layers }) => !(numbers(layers) && layers.length > 1 && layers.every(n => whole(n, 12)) && layers.length < 9)
    && "takes 'layers' as 2 to 8 sizes, each up to 12, such as [4, 7, 7, 3]" },
  matrix: { needs: [], takes: ['rows', 'columns'], check: ({ rows, columns }) => !(whole(rows, 20) && whole(columns, 28)) && "takes up to 20 'rows' and 28 'columns'" },
  chart: { needs: ['bars', 'lines'], takes: ['bars', 'lines', 'names'], both: true, check: ({ bars, lines }) =>
    bars && !numbers(bars) ? "takes 'bars' as a list of numbers"
      : lines && !(numbers(lines) || list(lines) && lines.every(line => numbers(line) && line.length > 1)) && "takes 'lines' as a list of numbers, or a list of those" },
  flow: { needs: ['nodes'], takes: ['edges', 'mark'], check({ nodes, edges, mark }) {
    if (typeof nodes !== 'object' || list(nodes)) return "takes 'nodes' as names, each with its [column, row]"
    const odd = Object.keys(nodes).find(name => !(numbers(nodes[name]) && nodes[name].length === 2))
    if (odd) return `needs a [column, row] for the node '${odd}'`
    if (mark && !Object.hasOwn(nodes, mark)) return `marks no node '${mark}'`
    for (const edge of edges ?? []) {
      const ends = EDGE.exec(edge)
      if (!ends) return `has the edge '${edge}', which should read 'From -> To'`
      const lost = ends.slice(1).find(name => !Object.hasOwn(nodes, name))
      if (lost) return `has the edge '${edge}', and no node '${lost}'`
    }
  } },
  page: { needs: [], takes: [] },
  slide: { needs: ['cards'], takes: ['mark'], check: ({ cards, mark }) => !(list(cards) && cards.length < 5) ? "takes 'cards' as a list of names, up to 4"
    : mark != null && !cards.includes(mark) && `marks no card '${mark}'` },
  terms: { needs: ['terms'], takes: ['columns'], check: ({ terms, columns }) => !(list(terms) && terms.length < 25) ? "takes 'terms' as a list, up to 24" : !whole(columns, 4) && "takes up to 4 'columns'" },
  ridge: { needs: [], takes: ['heights'], check: ({ heights }) => heights != null && !numbers(heights) && "takes 'heights' as a list of numbers" },
  loose: { needs: [], takes: [] },
}

// What a section of a landing page is told besides
const SECTION = ['label', 'side', 'see', 'at', 'height', 'wide']

const TEMPLATES = ['morph', 'thread', 'journey', 'map', 'matrix', 'depth', 'statement', 'notebook']
const OPTIONS = {
  template: { one_of: TEMPLATES },
  switch: { check: value => typeof value !== 'boolean' && !(list(value) && value.every(name => TEMPLATES.includes(name))) && `can be true, false or a list of ${TEMPLATES.join(', ')}` },
  colors: { check: value => !(typeof value === 'string' && ['accent', 'mono', 'identity', 'plasma', 'viridis', 'ember'].includes(value)) && !(list(value) && value.every(c => typeof c === 'string' && /^[^;{}<>\\]+$/.test(c)))
    && 'can be accent, mono, identity, plasma, viridis, ember, or a list of colors, quoted' },
  look: { one_of: ['blocks', 'lines'] },
  backdrop: { one_of: ['none', 'lattice', 'grid', 'field'] },
  type: { one_of: ['plain', 'mono', 'serif'] },
  pace: { check: value => !(Number.isFinite(value) && value >= .5 && value <= 3) && 'is a number from 0.5, quick, to 3, slow' },
  blocks: { check: value => !(Number.isInteger(value) && value >= 60 && value <= 900) && 'is a whole number from 60 to 900' },
}


function check_visual(item, fail, others = []) {
  /** Stops at an illustration that cannot be drawn as told. `others` are keys that are not the illustration's. */
  const known = Object.hasOwn(VISUALS, item.show) && VISUALS[item.show]
  if (!known) fail(`has 'show: ${item.show}', which can be ${Object.keys(VISUALS).join(', ')}`)
  const { needs, takes, check } = known
  if (needs.length && !needs.some(key => item[key] != null)) fail(`shows ${item.show}, which needs ${needs.map(key => `'${key}'`).join(' or ')}`)
  const valid = ['show', ...new Set([...needs, ...takes, ...ALWAYS])]
  const odd = Object.keys(item).find(key => !valid.includes(key) && !others.includes(key))
  if (odd) fail(`shows ${item.show}, which has no '${odd}' (it takes ${valid.slice(1).join(', ')})`)
  const wrong = check?.(item)
  if (wrong) fail(`shows ${item.show}, which ${wrong}`)
}


function check_section(section, fail) {
  if (section.show != null) check_visual(section, fail, SECTION)
  else {
    const odd = Object.keys(section).find(key => !SECTION.includes(key))
    if (odd) fail(`has no '${odd}' without a 'show' (it takes ${SECTION.join(', ')})`)
  }
  if (section.wide != null && typeof section.wide !== 'boolean') fail("takes 'wide' as true or false")
  if (section.side != null && !['left', 'right'].includes(section.side)) fail("has 'side', which can be left or right")
  if (section.at != null && !(numbers(section.at) && section.at.length === 2)) fail("takes 'at' as [column, row]")
  if (section.height != null && !(section.height >= 0 && section.height <= 1)) fail("takes 'height' from 0 to 1")
  for (const item of [section.see ?? []].flat()) if (typeof item !== 'string' && !item?.url) fail("takes 'see' as an address, or a list of them, each alone or with 'url', 'title', 'text' and 'image'")
}


function check_options(options, fail) {
  /** A page's `landing` settings, checked; the template's name alone will do. */
  const told = typeof options === 'string' ? { template: options } : options
  if (!told || typeof told !== 'object' || Array.isArray(told)) fail("takes 'landing' as a template's name, or settings")
  for (const [key, value] of Object.entries(told)) {
    const known = Object.hasOwn(OPTIONS, key) && OPTIONS[key]
    if (!known) fail(`has no 'landing.${key}' (it takes ${Object.keys(OPTIONS).join(', ')})`)
    const wrong = known.one_of ? !known.one_of.includes(value) && `can be ${known.one_of.join(', ')}` : known.check(value)
    if (wrong) fail(`has 'landing.${key}', which ${wrong}`)
  }
  return { template: TEMPLATES[0], ...told }
}


const PICTURES = ['image', 'before', 'after']

function each_picture(item, change) {
  /** Puts every picture an illustration or its links name through `change`. */
  for (const key of PICTURES) if (typeof item[key] === 'string') item[key] = change(item[key])
  if (Array.isArray(item.images)) item.images = item.images.map(one => typeof one === 'string' ? { image: change(one) } : { ...one, image: change(one.image) })
  if (item.see != null) item.see = [item.see].flat().map(one => typeof one === 'string' ? { url: one } : { ...one, ...(one.image && { image: change(one.image) }) })
}


module.exports = { ALWAYS, OPTIONS, SECTION, TEMPLATES, VISUALS, check_options, check_section, check_visual, each_picture }
