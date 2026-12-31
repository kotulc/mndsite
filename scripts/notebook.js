/**
 * A Jupyter notebook (`.ipynb`) as a page's Markdown: its text, its code as fenced blocks, and what each cell gave: text,
 * tables and pictures. Its frontmatter is a first cell between `---` lines, as in Quarto. A cell tagged `remove-input`,
 * `remove-output` or `remove-cell` leaves that out, as in Jupyter Book.
 */
const ENTITIES = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ', '&amp;': '&' }
const joined = said => Array.isArray(said) ? said.join('') : String(said ?? '')
const LONGEST = 60   // lines of printed text


function fence(text, kind = '') {
  /** Text in a fence longer than any in it. */
  const mark = '`'.repeat(Math.max(3, ...[...text.matchAll(/`{3,}/g)].map(([found]) => found.length + 1)))
  return `${mark}${kind}\n${text.replace(/\s+$/, '')}\n${mark}`
}


function table(html) {
  /** A data frame's HTML as a Markdown table, or null when it holds none. */
  const rows = [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map(([, row]) => [...row.matchAll(/<t([hd])[^>]*>([\s\S]*?)<\/t\1>/gi)]
    .map(([, , cell]) => cell.replace(/<[^>]*>/g, '').replace(/&(?:lt|gt|quot|#39|nbsp|amp);/g, e => ENTITIES[e]).replace(/\s+/g, ' ').trim().replace(/[|{\\]/g, c => `\\${c}`).replace(/</g, '&lt;')))
  if (rows.length < 2) return null
  const wide = Math.max(...rows.map(row => row.length))
  const line = row => `| ${[...row, ...Array(wide - row.length).fill('')].join(' | ')} |`
  return [line(rows[0]), `|${' --- |'.repeat(wide)}`, ...rows.slice(1).map(line)].join('\n')
}


function printed(text) {
  /** What a cell printed, without a terminal's colours, and not all of a log. */
  const lines = text.replace(/\u001b\[[0-9;]*m/g, '').replace(/\s+$/, '').split('\n')
  const more = lines.length - LONGEST
  return fence((more > 0 ? [...lines.slice(0, LONGEST), `… ${more} more line${more === 1 ? '' : 's'}`] : lines).join('\n'), 'text')
}


function output(out, name, keep) {
  /** One output as Markdown: the best of what it is given as. `name` is what a picture of it is kept under. */
  if (out.output_type === 'stream') return out.name === 'stderr' ? '' : printed(joined(out.text))
  if (out.output_type === 'error') return printed(`${out.ename}: ${out.evalue}`)
  const data = out.data ?? {}
  for (const [type, end] of [['image/png', 'png'], ['image/jpeg', 'jpg'], ['image/svg+xml', 'svg']]) {
    if (!data[type]) continue
    const held = joined(data[type])
    const alt = String(out.metadata?.alt ?? '').replace(/[[\]\n]/g, ' ')
    return `![${alt}](${keep(`${name}.${end}`, end === 'svg' ? Buffer.from(held) : Buffer.from(held, 'base64'))})`
  }
  if (data['text/markdown']) return joined(data['text/markdown'])
  const shown = data['text/html'] && table(joined(data['text/html']))
  if (shown) return shown
  const text = joined(data['text/plain'])
  // What a figure, a chart or a widget is called in memory says nothing to a reader
  return !text.trim() || /^\s*(<[\w.]+ [^\n]*>|Figure\(|FigureWidget\(|alt\.\w+Chart)/.test(text) ? '' : printed(text)
}


function notebook_markdown(text, keep = name => name) {
  /** The page. `keep(name, bytes)` publishes a picture and gives its address. */
  const { cells = [], metadata = {} } = JSON.parse(text)
  const language = metadata.language_info?.name ?? metadata.kernelspec?.language ?? 'python'
  const has = (cell, tag) => [cell.metadata?.tags ?? []].flat().map(said => String(said).replace(/_/g, '-')).includes(tag)
  const parts = cells.flatMap((cell, i) => {
    // A picture pasted into the text is kept in the cell
    const source = joined(cell.source).replace(/\]\(attachment:([^)\s]+)/g, (all, name) => {
      const [held] = Object.values(cell.attachments?.[name] ?? {})
      return held ? `](${keep(`${i + 1}-${name}`, Buffer.from(joined(held), 'base64'))}` : all
    })
    if (has(cell, 'remove-cell')) return []
    if (cell.cell_type !== 'code') return cell.cell_type === 'markdown' || i === 0 ? [source] : []
    const given = has(cell, 'remove-output') ? [] : (cell.outputs ?? []).map((out, n) => output(out, `${i + 1}-${n + 1}`, keep))
    return [...(source.trim() && !has(cell, 'remove-input') ? [fence(source, language)] : []), ...given]
  }).filter(part => part.trim())
  return parts.join('\n\n') + '\n'
}


module.exports = { notebook_markdown }
