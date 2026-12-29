/** The page frame has one home, styles/frame.css. An edge set anywhere else is how the navbar, the ribbon and the content
 *  came apart before; what this cannot see, `scripts/check-frame.mjs` measures in a browser. */
const fs = require('fs')
const path = require('path')

const ROOT = path.join(__dirname, '../..')
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

// The parts that stand on the frame's lines, as the last thing a selector names
const PART = /(?:^|[\s>+~])(\.nextra-nav-container nav|\.nextra-nav-container nav > (\*|a:first-child|\.nextra-search|\.navbar-icons)|\.navbar-icons|\.site-ribbon|\.site-ribbon-(row|end|views)|\.site-app|\.nextra-content|\.nextra-content > main|article|article > main|\.nextra-toc|\.nextra-sidebar-container(\.md\\:nx-[\w-]+)?|footer|\.site-frame)(:(not|has|is)\(.*\))*$/
const EDGE = /(^|[;{\s])(max-width|width|min-width|(padding|margin)(-inline(-start|-end)?|-left|-right)?|inset-inline(-start|-end)?|left|right|grid-template-columns|justify-content)\s*:/


function rules(css) {
  /** Each innermost rule: its selectors and what it sets. */
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selectors, body]) => ({ selectors: selectors.split(/,(?![^(]*\))/).map(s => s.trim()), body }))
}


test('test_only_the_frame_sets_the_edges_of_its_parts', () => {
  const found = ['styles/global.css', 'components/feed/feed.css'].flatMap(file => rules(read(file))
    .flatMap(({ selectors, body }) => EDGE.test(body) ? selectors.filter(s => PART.test(s)).map(s => `${file}: ${s} { ${body.trim().replace(/\s+/g, ' ')} }`) : []))
  expect(found).toEqual([])
})

test('test_the_navbar_the_ribbon_and_the_body_share_their_lines', () => {
  const css = rules(read('styles/frame.css'))
  const grids = css.filter(r => /grid-template-columns/.test(r.body))
  // The ribbon's sides are one size, which is what keeps its links in the middle
  expect(grids.filter(r => r.selectors.includes('.site-ribbon') && /1fr\) minmax\(0, auto\) minmax\(max-content, 1fr\)/.test(r.body))).toHaveLength(1)
  expect(grids.some(r => r.selectors.includes('div:has(> .nextra-sidebar-container):has(> article)') && /var\(--frame-side\)/.test(r.body))).toBe(true)
  // Sides of one size at the window's edges keep the search in the middle of it
  expect(css.some(r => r.selectors.includes('.nextra-nav-container nav') && /var\(--frame-side\) minmax\(0, 1fr\) var\(--frame-side\)/.test(r.body))).toBe(true)
  const inset = css.find(r => /padding-inline: var\(--frame-pad\)/.test(r.body))
  expect(inset.selectors).toEqual(expect.arrayContaining(['.site-frame', '.nextra-nav-container nav', '.site-ribbon', 'div:has(> .nextra-sidebar-container):has(> article)']))
})

test('test_no_kind_of_page_has_a_frame_of_its_own', () => {
  // The navbar moved between a page and its cards when apps had their own width (`html:has(.site-app) { --frame-max: 100% }`)
  const own = ['styles/frame.css', 'styles/global.css', 'components/feed/feed.css'].flatMap(file => rules(read(file)))
    .filter(r => /--frame-(main|pad|gap|side|inset|max)\s*:/.test(r.body)).flatMap(r => r.selectors)
  expect([...new Set(own)]).toEqual([':root'])
  expect(read('styles/frame.css')).toMatch(/html \{ overflow-y: scroll; \}/)
})

test('test_no_component_sets_the_frames_width_itself', () => {
  const files = fs.readdirSync(path.join(ROOT, 'components')).filter(f => f.endsWith('.jsx')).map(f => `components/${f}`)
  expect(files.filter(f => /max-w-\[90rem\]|90rem/.test(read(f)))).toEqual([])
})
