/**
 * The blocks any page may hold, as fenced YAML: a `stage` (projects or pages to scan between, one
 * large at a time) and a `stack` (a deck or a folder of pages, closed as a pile of cards, opening
 * over the whole window), and a `network` list (the projects, news or charts of the index the site
 * belongs to), and the site's system `cards` (one, a list, or a drawing of several). Each becomes its component here, so a page stays plain Markdown.
 */
const yaml = require('js-yaml')
const { SHOWS } = require('./system')

const BLOCKS = {
  stage: { component: 'Stage', needs: ['open', 'learn', 'docs'], several: true, also: ['title', 'text', 'image'] },
  stack: { component: 'Stack', needs: ['deck', 'pages'], also: ['title', 'text', 'cover', 'start'] },
  network: { component: 'Network', needs: ['show'], also: ['title', 'limit', 'kind', 'play'], one_of: { show: ['projects', 'activity', 'charts'] } },
  cards: { component: 'Cards', needs: ['show', 'card'], also: ['cards', 'by', 'inside', 'title', 'text', 'tags'], one_of: { show: ['open', ...SHOWS] } },
}
const FENCE = /^ {0,3}(`{3,}|~{3,})\s*(\S*)/


function read_block(kind, text, source, check) {
  /** A block's items, checked: one mapping, or a list of them. A stage may name a folder's pages instead.
   *  `check` is given each item, to refuse or complete it by what only the site can tell. */
  const fail = why => { throw new Error(`${source}: a ${kind} block ${why}`) }
  let value
  try { value = yaml.load(text) } catch (error) { fail(`does not read: ${error.message}`) }
  if (kind === 'stage' && value?.pages) return { pages: String(value.pages) }
  const items = [value].flat()
  const { needs, several, also, one_of = {} } = BLOCKS[kind]
  for (const item of items) {
    if (!item || typeof item !== 'object') fail(`holds 'key: value' lines, or a list of them`)
    const given = needs.filter(key => item[key]).length
    if (several ? !given : given !== 1) fail(`needs ${needs.map(k => `'${k}'`).join(' or ')} for each item`)
    const odd = Object.keys(item).find(key => ![...needs, ...also].includes(key))
    if (odd) fail(`has no '${odd}' (it takes ${[...needs, ...also].join(', ')})`)
    for (const [key, values] of Object.entries(one_of)) {
      if (item[key] != null && !values.includes(item[key])) fail(`has '${key}: ${item[key]}', which can be ${values.join(', ')}`)
    }
    check?.(kind, item, fail)
  }
  return { items }
}


function block_markup(body, source, address, check) {
  /** A page's body with its blocks as components, imported from `address(name)`. */
  const out = []
  const used = new Set()
  let fence = null
  for (const line of body.split('\n')) {
    const mark = FENCE.exec(line)
    if (!fence) {
      if (mark) fence = { mark: mark[1], kind: Object.hasOwn(BLOCKS, mark[2]) ? mark[2] : null, lines: [] }
      if (!fence?.kind) out.push(line)
      continue
    }
    const closes = mark && !mark[2] && mark[1][0] === fence.mark[0] && mark[1].length >= fence.mark.length
    if (!fence.kind) out.push(line)
    else if (!closes) fence.lines.push(line)
    else {
      const { component } = BLOCKS[fence.kind]
      used.add(component)
      const props = JSON.parse(JSON.stringify(read_block(fence.kind, fence.lines.join('\n'), source, check)))
      out.push('', `<Site${component} ${Object.entries(props).map(([k, v]) => `${k}={${JSON.stringify(v)}}`).join(' ')} />`, '')
    }
    if (closes) fence = null
  }
  if (!used.size) return body
  return [...[...used].map(name => `import Site${name} from ${JSON.stringify(address(name))}`), '', ...out].join('\n')
}


function without_blocks(text) {
  /** A page's text without its blocks, for search and excerpts. */
  return text.replace(/^(`{3,}|~{3,})\s*(stage|stack|network|cards)\s*\n[\s\S]*?^\1\s*$\n?/gm, '')
}


function decks_in(text, source) {
  /** The decks a page shows in its stacks. */
  return [...text.matchAll(/^(`{3,}|~{3,})\s*stack\s*\n([\s\S]*?)^\1\s*$/gm)]
    .flatMap(found => read_block('stack', found[2], source).items).filter(item => item.deck)
}


module.exports = { block_markup, decks_in, without_blocks }
