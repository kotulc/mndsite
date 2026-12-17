const markerName = 'MndReadingArticle'

function readingDepth(frontmatter, config = {}) {
  if (config.reading_cards === false || frontmatter.reading_cards === false) return 0
  const depth = frontmatter.reading_cards_depth ?? config.reading_cards?.max_depth
  if (depth != null) {
    if (depth !== 2 && depth !== 3) throw new Error('reading_cards_depth must be 2 or 3')
    return depth
  }
  // A list of anchors or a map of previews turns cards on at depth 2
  const cards = frontmatter.reading_cards
  return cards && typeof cards === 'object' && Object.keys(cards).length ? 2 : 0
}

function readingMarkup(body, depth, cards, importPath) {
  if (!depth) return body
  // A list names the only `##` sections to fold; a map gives previews and folds every section
  const only = Array.isArray(cards) ? ` only="${cards.join(' ')}"` : ''
  const previews = cards && typeof cards === 'object' && !Array.isArray(cards) ? cards : {}
  return `\nimport ${markerName} from ${JSON.stringify(importPath)}\n\n<${markerName} depth="${depth}"${only} summaries={${JSON.stringify(previews)}} />\n\n${body}`
}

function textContent(node) {
  return node.type === 'text' ? node.value : (node.children || []).map(textContent).join('')
}

function sectionsFor(tree) {
  const marker = tree.children.find(node => node.type === 'mdxJsxFlowElement' && node.name === markerName)
  if (!marker) return null
  const attribute = name => marker.attributes.find(attribute => attribute.name === name)?.value
  const maxDepth = Number(attribute('depth'))
  const only = attribute('only')?.split(' ')
  const intro = []
  const roots = []
  const stack = []

  for (const node of tree.children) {
    if (node === marker) continue
    if (node.type === 'mdxjsEsm') {
      intro.push(node)
      continue
    }
    const level = node.type === 'element' ? Number(/^h([1-6])$/.exec(node.tagName)?.[1]) : NaN
    while (level >= 2 && stack.length && stack.at(-1).level >= level) stack.pop()
    const folds = level === 2 ? !only || only.includes(node.properties?.id) : stack.length > 0
    if (node.properties?.id && level >= 2 && level <= maxDepth && folds) {
      const section = { id: node.properties.id, title: textContent(node), level, heading: node, body: [] }
      ;(stack.length ? stack.at(-1).body : roots).push(section)
      stack.push(section)
    } else {
      // After the first card, a section left plain reads in place between the cards
      ;(stack.length ? stack.at(-1).body : roots.length ? roots : intro).push(node)
    }
  }
  return { marker, intro, roots }
}

function cardNode({ id, title, heading, body }) {
  // The visible disclosure header owns the original fragment, even when closed.
  const properties = { ...heading.properties }
  delete properties.id
  return {
    type: 'element',
    tagName: 'div',
    properties: { dataReadingId: id, dataReadingTitle: title },
    children: [{ ...heading, properties }, ...body.map(node => node.heading ? cardNode(node) : node)],
  }
}

function readingCards() {
  return tree => {
    const sections = sectionsFor(tree)
    if (!sections) return
    const { marker, intro, roots } = sections
    marker.children = roots.map(node => node.heading ? cardNode(node) : node)
    tree.children = roots.some(node => node.heading) ? [...intro, marker] : [...intro, ...roots]
  }
}

function sectionIndex(tree) {
  const sections = sectionsFor(tree)
  const cards = []

  function index({ id, title, level, body }, parents) {
    const text = [title, ...body.filter(node => !node.heading).map(textContent)].join(' ').replace(/\s+/g, ' ').trim()
    cards.push({ id, title, level, parents, text })
    for (const child of body.filter(node => node.heading)) index(child, [...parents, title])
  }

  for (const section of (sections?.roots || []).filter(node => node.heading)) index(section, [])
  return cards
}

module.exports = readingCards
module.exports.readingDepth = readingDepth
module.exports.readingMarkup = readingMarkup
module.exports.sectionIndex = sectionIndex
