/**
 * Landing pages written in Markdown (`layout: landing` with `sections: home/Landing`). Each `##`
 * is a section, what comes before the first is the opening one, and a fenced `section` block of
 * YAML in a section holds its settings. `parts` lists more files whose sections follow, in order.
 *
 * The site's component draws them: it gets `page` (the frontmatter), `sections` (each one's title
 * and settings) and, as children, each section's Markdown in a <div>, in the same order.
 */
const fs   = require('fs')
const path = require('path')
const yaml = require('js-yaml')

// A folder of Markdown that other pages include, not published as pages itself
const PARTS = '_parts'

const FENCE = /^ {0,3}(`{3,}|~{3,})\s*(\S*)/


function frontmatter_end(text) {
  /** Where a file's body starts, after any frontmatter. */
  return text.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/)?.[0].length ?? 0
}


function with_parts(raw, fm, file) {
  /** A landing page's text with its `parts` after it; any other page's as it is. */
  if (fm.layout !== 'landing' || fm.parts == null) return raw
  if (!Array.isArray(fm.parts)) throw new Error(`${file}: 'parts' must be a list of files`)
  const texts = fm.parts.map(name => {
    const part = path.resolve(path.dirname(file), String(name))
    if (!fs.existsSync(part)) throw new Error(`${file}: no part '${name}'`)
    const text = fs.readFileSync(part, 'utf8').replace(/\r\n?/g, '\n')
    return text.slice(frontmatter_end(text)).trim()
  })
  return [raw.trimEnd(), ...texts].join('\n\n') + '\n'
}


function split(body, source) {
  /** A body as `{ imports, sections }`; a section is `{ title, settings, markdown }`. */
  const imports = []
  const sections = [{ title: '', lines: [], yaml: null }]
  let fence = null

  for (const line of body.split('\n')) {
    const at = sections.at(-1)
    const mark = FENCE.exec(line)
    if (fence) {
      const closes = mark && !mark[2] && mark[1][0] === fence.mark[0] && mark[1].length >= fence.mark.length
      if (closes && fence.settings) at.yaml = fence.lines.join('\n')
      else (fence.settings ? fence : at).lines.push(line)
      if (closes) fence = null
    } else if (mark) {
      fence = { mark: mark[1], settings: mark[2] === 'section', lines: [] }
      if (fence.settings && at.yaml != null) throw new Error(`${source}: '${at.title || 'the opening'}' has two section blocks`)
      if (!fence.settings) at.lines.push(line)
    } else if (/^import\s.*from\s+['"]/.test(line)) {
      if (!imports.includes(line)) imports.push(line)
    } else if (/^##\s/.test(line)) {
      sections.push({ title: line.replace(/^##\s+/, '').replace(/\s*\[#[^\]]+\]\s*$/, '').trim(), lines: [line], yaml: null })
    } else {
      const title = !at.title && /^#\s+(.+)/.exec(line)
      if (title) at.title = title[1].trim()
      at.lines.push(line)
    }
  }

  return {
    imports,
    sections: sections
      .map(({ title, lines, yaml: text }) => ({ title, settings: settings(text, title, source), markdown: lines.join('\n').trim() }))
      .filter(section => section.markdown || Object.keys(section.settings).length),
  }
}


function settings(text, title, source) {
  /** A section block's YAML as settings, its problems named by the section's title. */
  const place = `${source}: '${title || 'the opening'}'`
  let value
  try { value = yaml.load(text || '') ?? {} } catch (error) { throw new Error(`${place}: ${error.message}`) }
  if (typeof value !== 'object' || Array.isArray(value)) throw new Error(`${place}: a section block holds 'key: value' lines`)
  return value
}


function landing_markup(body, fm, source) {
  /** The MDX that hands a landing page's sections to its component. */
  if (!/^[\w-]+(?:\/[\w-]+)*$/.test(fm.sections)) {
    throw new Error(`${source}: 'sections' names a component in the site's folder, such as home/Landing`)
  }
  const { imports, sections } = split(body, source)
  const props = value => JSON.stringify(JSON.parse(JSON.stringify(value)))
  return [
    `import LandingSections from '@site/${fm.sections}'`, ...imports, '',
    `<LandingSections page={${props(fm)}} sections={${props(sections.map(s => ({ ...s.settings, title: s.title })))}}>`, '',
    ...sections.flatMap(section => ['<div>', '', section.markdown, '', '</div>', '']),
    '</LandingSections>', '',
  ].join('\n')
}


function without_settings(text) {
  /** A page's text without its section blocks, for search, excerpts and cards. */
  return text.replace(/^(`{3,}|~{3,})\s*section\s*\n[\s\S]*?^\1\s*$\n?/gm, '')
}


module.exports = { PARTS, landing_markup, split, with_parts, without_settings }
