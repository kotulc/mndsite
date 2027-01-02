/**
 * The blocks any page may hold, as fenced YAML: a `stage` (projects or pages to scan between, one
 * large at a time), a `grid` (the same as a wall of pictures) and a `stack` (a deck or a folder of pages, closed as a pile of cards, opening
 * over the whole window), and a `network` list (the projects, members, news or charts of the index the site
 * belongs to), an `app` (the way into one), the site's system `cards` (one, a list, or a drawing of several), a `video`, two
 * pictures to `compare`, a `visual` (an illustration that moves), and a `form` to write with. Each becomes its component here, so a page stays plain Markdown.
 */
const yaml = require('js-yaml')
const { SHOWS } = require('./system')
const { VISUALS, check_visual } = require('./visuals')

const BLOCKS = {
  stage: { component: 'Stage', needs: ['open', 'learn', 'docs'], several: true, also: ['title', 'text', 'image'] },
  grid: { component: 'Grid', needs: ['open', 'learn', 'docs'], several: true, also: ['title', 'text', 'image'] },
  stack: { component: 'Stack', needs: ['deck', 'pages'], also: ['title', 'text', 'cover', 'start'] },
  network: { component: 'Network', needs: ['show'], also: ['title', 'limit', 'kind', 'play'], one_of: { show: ['projects', 'members', 'activity', 'charts'] } },
  app: { component: 'Launch', needs: ['open'], also: ['title', 'image'] },
  cards: { component: 'Cards', needs: ['show', 'card'], also: ['cards', 'by', 'rows', 'columns', 'inside', 'of', 'title', 'text', 'tags'], one_of: { show: SHOWS } },
  video: { component: 'Video', needs: ['url'], also: ['title', 'image'] },
  compare: { component: 'Compare', needs: ['before'], also: ['after', 'names', 'title', 'text'] },
  visual: { component: 'landing/Visual', needs: ['show'], also: [...new Set(Object.values(VISUALS).flatMap(({ needs, takes }) => [...needs, ...takes])), 'open', 'alt'] },
  form: { component: 'Form', needs: ['to', 'action'], also: ['fields', 'button'] },
}
// The kind, then `source` where the page also shows what was written
const FENCE = /^ {0,3}(`{3,}|~{3,})\s*(\S*)\s*(\S*)/


const FIELDS = ['text', 'email', 'tel', 'url', 'number', 'date', 'long']

/** What a block's own words must be, beyond which there are. */
const CHECKS = {
  visual: (item, fail) => check_visual(item, fail),
  video: (item, fail) => { if (!/^(https?:\/\/|\/(?!\/))\S+$/.test(item.url)) fail(`has 'url: ${item.url}', which is no web address or file of the site`) },
  compare: (item, fail) => {
    if (!item.after) fail("needs 'after', the newer picture")
    if (item.names != null && !(Array.isArray(item.names) && item.names.length === 2)) fail("takes 'names' as two, such as [2020, Today]")
    if (item.names) item.names = item.names.map(String)
  },
  form: (item, fail) => {
    if (item.to && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(item.to)) fail(`has 'to: ${item.to}', which is no email address`)
    if (item.action && !/^https:\/\/\S+$/.test(item.action)) fail("needs 'action' to be the https address of a form service")
    const fields = item.fields ?? ['Name', { name: 'Email', type: 'email', required: true }, { name: 'Message', type: 'long', required: true }]
    if (!Array.isArray(fields) || !fields.length) fail("takes 'fields' as a list")
    item.fields = fields.map(field => typeof field === 'object' ? field : { name: field })
    for (const { name, type } of item.fields) if (!name || (type && !FIELDS.includes(type))) fail(`has a field that needs a 'name', and a 'type' of ${FIELDS.join(', ')}`)
  },
}


function read_block(kind, text, source, check) {
  /** A block's items, checked: one mapping, or a list of them. A stage or grid may name a folder's pages instead.
   *  `check` is given each item, to refuse or complete it by what only the site can tell. */
  const fail = why => { throw new Error(`${source}: a ${kind} block ${why}`) }
  let value
  try { value = yaml.load(text) } catch (error) { fail(`does not read: ${error.message}`) }
  if (['stage', 'grid'].includes(kind) && value?.pages) return { pages: String(value.pages) }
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
    CHECKS[kind]?.(item, fail)
    check?.(kind, item, fail)
  }
  return { items }
}


const local = component => `Site${component.split('/').at(-1)}`

function block_markup(body, source, address, check) {
  /** A page's body with its blocks as components, imported from `address(name)`. */
  const out = []
  const used = new Set()
  let fence = null
  for (const line of body.split('\n')) {
    const mark = FENCE.exec(line)
    if (!fence) {
      if (mark) fence = { mark: mark[1], kind: Object.hasOwn(BLOCKS, mark[2]) ? mark[2] : null, source: mark[3] === 'source', lines: [] }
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
      out.push('', `<${local(component)} ${Object.entries(props).map(([k, v]) => `${k}={${JSON.stringify(v)}}`).join(' ')} />`, '')
      if (fence.source) out.push('~~~~~md', '```' + fence.kind, ...fence.lines, '```', '~~~~~', '')
    }
    if (closes) fence = null
  }
  if (!used.size) return body
  return [...[...used].map(name => `import ${local(name)} from ${JSON.stringify(address(name))}`), '', ...out].join('\n')
}


const BLOCK = new RegExp(`^(\`{3,}|~{3,})\\s*(${Object.keys(BLOCKS).join('|')})(?:[ \\t]+source)?\\s*\\n[\\s\\S]*?^\\1\\s*$\\n?`, 'gm')

function without_blocks(text) {
  /** A page's text without its blocks, for search and excerpts. */
  return text.replace(BLOCK, '')
}


function decks_in(text, source) {
  /** The decks a page shows in its stacks. */
  return [...text.matchAll(/^(`{3,}|~{3,})\s*stack(?:[ \t]+source)?\s*\n([\s\S]*?)^\1\s*$/gm)]
    .flatMap(found => read_block('stack', found[2], source).items).filter(item => item.deck)
}


module.exports = { BLOCKS, block_markup, decks_in, without_blocks }
