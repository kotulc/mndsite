/** A page as a PowerPoint file: a title, then a slide for each section with its text, lists, tables and pictures. */
import pptx from 'pptxgenjs'

// The slide, in inches, and how much text fits under its title
const WIDE = 13.33
const EDGE = 0.7
const TOP = 1.5
const LINES = 15
const LETTERS = 105
const BLOCKS = 'h2, h3, h4, p, li, pre, table, img, summary'


const words = node => node.textContent.replace(/\s+/g, ' ').trim()
const hidden = node => node.closest('[aria-hidden="true"], .page-options, .page-contents-panel, .page-crumbs, .page-header, .label-row, nav, script, style, .sr-only')


function own_words(item) {
  /** What a list's item says itself, without the lists inside it. */
  const copy = item.cloneNode(true)
  copy.querySelectorAll('ul, ol, table, pre').forEach(inner => inner.remove())
  return words(copy)
}


function lines_of(paragraph) {
  /** A paragraph's lines, where it is broken into some; one all in bold is a heading of those after it. */
  const copy = paragraph.cloneNode(true)
  copy.querySelectorAll('br').forEach(br => br.replaceWith('\u2028'))
  const bold = new Set([...copy.querySelectorAll('strong, b')].map(words))
  const lines = copy.textContent.split('\u2028').map(text => text.replace(/\s+/g, ' ').trim())
  return lines.map(text => ({ text, head: bold.has(text) }))
}


export function sections_of(main) {
  /** A page's sections by its h2 headings, each with its rows of text, its tables and its pictures. */
  const sections = [{ title: '', rows: [], tables: [], pictures: [] }]
  for (const node of main.querySelectorAll(BLOCKS)) {
    const tag = node.tagName.toLowerCase()
    const at = sections.at(-1)
    if (hidden(node) || tag !== 'table' && node.closest('table') || tag === 'p' && node.closest('li') || tag !== 'pre' && node.closest('pre')) continue
    if (tag === 'h2' || tag === 'summary' && !node.querySelector('h2, h3, h4') && !node.closest('details details')) sections.push({ title: words(node), rows: [], tables: [], pictures: [] })
    else if (tag === 'table') at.tables.push([...node.rows].map(row => [...row.cells].map(words)))
    else if (tag === 'img') at.pictures.push(node)
    else if (tag === 'pre') at.rows.push(...node.textContent.replace(/\n$/, '').split('\n').map(text => ({ text, code: true })))
    else if (tag === 'li') at.rows.push({ text: own_words(node), level: [...ancestors(node, main)].filter(up => /^[UO]L$/.test(up.tagName)).length })
    else if (tag === 'p') at.rows.push(...lines_of(node))
    else at.rows.push({ text: words(node), head: true })
  }
  return sections.map(s => ({ ...s, rows: s.rows.filter(row => row.text) })).filter(s => s.title || s.rows.length || s.tables.length || s.pictures.length)
}


function* ancestors(node, top) {
  for (let at = node.parentElement; at && at !== top; at = at.parentElement) yield at
}


const takes = row => Math.ceil(row.text.length / LETTERS) + (row.head ? 1 : 0.3)


export function pages_of(rows) {
  /** Rows cut where a slide is full: at the last heading where that leaves it half full, and never under one. */
  const pages = [[]]
  for (const row of rows) {
    const page = pages.at(-1)
    if (page.length && [...page, row].reduce((sum, one) => sum + takes(one), 0) > LINES) {
      const head = page.findLastIndex(one => one.head)
      pages.push(head > 0 && head >= page.length / 2 ? page.splice(head) : [])
    }
    pages.at(-1).push(row)
  }
  return pages.filter(page => page.length)
}


async function picture_of(image) {
  /** A picture as PNG data with its shape; none for one the browser may not read, such as another site's. */
  try {
    await image.decode()
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 1600 / (image.naturalWidth || 1))
    canvas.width = Math.round(image.naturalWidth * scale)
    canvas.height = Math.round(image.naturalHeight * scale)
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
    return { data: canvas.toDataURL('image/png'), shape: canvas.width / canvas.height }
  } catch { return null }
}


function accent_of() {
  /** The site's accent as the file writes a color. */
  const canvas = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d')
  canvas.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--mnd-accent').trim() || '#2563eb'
  canvas.fillRect(0, 0, 1, 1)
  return [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3).map(n => n.toString(16).padStart(2, '0')).join('').toUpperCase()
}


export async function save_slides(main) {
  /** Make the file and give it to the browser to save. */
  const title = words(main.querySelector('h1')) || document.title
  const deck = new pptx()
  deck.layout = 'LAYOUT_WIDE'
  deck.title = title
  const accent = accent_of()
  const room = { x: EDGE, w: WIDE - 2 * EDGE }

  const front = deck.addSlide()
  front.addShape('rect', { x: EDGE, y: 2.7, w: 0.9, h: 0.07, fill: { color: accent } })
  front.addText(title, { ...room, y: 2.9, h: 1.1, fontSize: 40, bold: true, valign: 'top', margin: 0 })
  const said = document.querySelector('meta[name="description"]')?.content
  if (said) front.addText(said, { ...room, y: 4.1, h: 1, fontSize: 18, color: '555555', valign: 'top', margin: 0 })
  front.addText([{ text: location.href.split('#')[0], options: { hyperlink: { url: location.href.split('#')[0] }, color: accent } }], { ...room, y: 6.6, h: 0.4, fontSize: 12, margin: 0 })

  const slide = name => {
    const made = deck.addSlide()
    made.addText(name || title, { ...room, y: 0.45, h: 0.7, fontSize: 28, bold: true, margin: 0, fit: 'shrink' })
    made.addShape('rect', { x: EDGE, y: 1.2, w: 0.6, h: 0.05, fill: { color: accent } })
    return made
  }
  for (const { title: name, rows, tables, pictures } of sections_of(main)) {
    for (const page of pages_of(rows)) slide(name).addText(page.map(({ text, head, code, level }) => ({ text, options: {
      breakLine: true, fontSize: head ? 18 : code ? 12 : 16, bold: Boolean(head), color: head ? accent : '222222', paraSpaceAfter: code ? 0 : 6,
      ...(code && { fontFace: 'Consolas' }), ...(level && { bullet: true, indentLevel: level - 1 }) } })), { ...room, y: TOP, h: 5.5, valign: 'top', margin: 0, fit: 'shrink' })
    for (const table of tables) {
      const columns = Math.max(...table.map(row => row.length))
      slide(name).addTable(table.map((row, i) => Array.from({ length: columns }, (_, n) => ({ text: row[n] ?? '', options: { bold: !i, ...(!i && { color: 'FFFFFF', fill: { color: accent } }) } }))),
        { ...room, y: TOP, fontSize: 12, border: { type: 'solid', pt: 0.5, color: 'CCCCCC' }, autoPage: true, autoPageRepeatHeader: true, newSlideStartY: 0.7 })
    }
    for (const image of pictures) {
      const made = await picture_of(image)
      if (!made) continue
      const w = Math.min(room.w, 5.3 * made.shape)
      slide(name).addImage({ data: made.data, x: (WIDE - w) / 2, y: TOP, w, h: w / made.shape, altText: image.alt })
    }
  }
  await deck.writeFile({ fileName: `${title.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'page'}.pptx` })
}
