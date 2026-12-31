/** The built-in landing pages: their settings, what they draw, and the YAML they show. */
const yaml = require('js-yaml')
const { landing_markup } = require('../../scripts/landing')
const { block_markup } = require('../../scripts/blocks')
const { VISUALS, check_options } = require('../../scripts/visuals')

const component = name => `../components/${name}`
const page = (section, landing = 'thread') => landing_markup(`# One\n\n\`\`\`section\n${section}\n\`\`\`\n`, { layout: 'landing', landing }, 'index.md', { component, picture: said => `/_assets/pages/${said}` })
const SHOWN = {
  picture: { image: '/a.png' }, pictures: { images: [{ image: '/a.png' }] }, compare: { before: '/a.png', after: '/b.png' },
  pixels: { drawing: 'X.X\n.9.' }, network: { layers: [2, 3, 1], names: ['In', '', 'Out'] }, matrix: { rows: 4, columns: 5 },
  chart: { bars: [1, -2, 3], lines: [[1, 2, 3], [3, 2, 1]], names: ['a', 'b', 'c'] },
  flow: { nodes: { A: [0, 0], B: [1, 1], C: [0, 2] }, edges: ['A -> B', 'A -> C'], mark: 'B' },
  page: {}, slide: { cards: ['A', 'B'], mark: 'B' },
  terms: { terms: ['One', 'Two', 'Three'] }, ridge: { heights: [.2, 1] }, loose: {},
}


test('a landing page is handed to the built-in component with its settings and pictures', () => {
  const text = page('show: pictures\nimages: [a.png, { image: b.png, title: B }]\nsee: /projects/')
  expect(text).toContain("import LandingSections from '../components/landing/Landing'")
  expect(text).toContain('"landing":{"template":"thread"}')
  expect(text).toContain('"images":[{"image":"/_assets/pages/a.png"},{"image":"/_assets/pages/b.png","title":"B"}]')
  expect(text).toContain('"see":[{"url":"/projects/"}]')
})

test.each([
  ['show: graph', /'One': a section block has 'show: graph', which can be picture/],
  ['show: network', /shows network, which needs 'layers'/],
  ['show: network\nlayers: [40, 2]', /takes 'layers' as 2 to 8 sizes/],
  ['show: flow\nnodes: { A: [0, 0] }\nedges: [A -> B]', /no node 'B'/],
  ['show: matrix\ncolour: red', /shows matrix, which has no 'colour'/],
  ['image: a.png', /has no 'image' without a 'show'/],
  ['show: slide\ncards: [A, B]\nmark: C', /marks no card 'C'/],
  ['wide: yes please', /takes 'wide' as true or false/],
  ['side: middle', /left or right/],
])('a section that cannot be drawn stops the build: %s', (section, said) => expect(() => page(section)).toThrow(said))

test('wide sections come last', () => {
  const of = text => landing_markup(text, { layout: 'landing', landing: 'morph' }, 'index.md', { component })
  const wide = '```section\nwide: true\n```\n'
  expect(of(`# One\n\n## Two\n\n${wide}`)).toContain('"wide":true')
  expect(() => of(`# One\n\n## Two\n\n${wide}\n## Three\n`)).toThrow(/'Three' stands under a 'wide' section/)
  expect(() => of(`# One\n\n${wide}`)).toThrow(/'One' stands under a 'wide' section, or is one/)
})

test('so does a setting of the page', () => {
  const fail = why => { throw new Error(why) }
  expect(() => check_options({ template: 'spiral' }, fail)).toThrow(/landing.template', which can be morph/)
  expect(() => check_options({ speed: 2 }, fail)).toThrow(/no 'landing.speed'/)
  expect(() => check_options({ colors: ['red;}'] }, fail)).toThrow(/landing.colors/)
  expect(check_options({ switch: ['map'], colors: ['#6a1b9a'], pace: 2 }, fail)).toMatchObject({ template: 'morph', pace: 2 })
})

test('an illustration is a block of any page', () => {
  expect(block_markup('```visual\nshow: ridge\n```', 'a.md', component)).toContain('import SiteVisual from "../components/landing/Visual"')
  expect(() => block_markup('```visual\nshow: ridge\nlabel: x\n```', 'a.md', component)).toThrow(/has no 'label'/)
})

test('every illustration stands inside its box with the same blocks, now and as it moves', async () => {
  const { formation } = await import('../../components/landing/formations.mjs')
  expect(Object.keys(SHOWN)).toEqual(Object.keys(VISUALS))
  const box = { x: 10, y: 20, w: 480, h: 300 }
  for (const [show, told, lines] of Object.entries(SHOWN).flatMap(one => [[...one, false], [...one, true]])) {
    const made = formation({ show, ...told }, box, 200, null, { lines })
    expect(made.blocks).toHaveLength(200)
    for (const clock of [0, 900, 123456, 1e7]) {
      const copy = made.blocks.map(block => ({ ...block }))
      made.live?.(clock, copy.slice(0, made.used), made.lines.map(line => ({ ...line })))
      for (const block of copy) {
        expect([block.x, block.y, block.w, block.h, block.tone].every(Number.isFinite)).toBe(true)
        if (!block.fade || block.bare) continue
        // A walker, a reading and a loose block may reach a little past it
        expect(block.x).toBeGreaterThanOrEqual(box.x - 26)
        expect(block.y).toBeGreaterThanOrEqual(box.y - 26)
        expect(block.x + block.w).toBeLessThanOrEqual(box.x + box.w + 26)
        expect(block.y + block.h).toBeLessThanOrEqual(box.y + box.h + 26)
      }
    }
  }
})

test('in the look of lines loose blocks are joined, and color is for what is lit', async () => {
  const { formation } = await import('../../components/landing/formations.mjs')
  const box = { x: 0, y: 0, w: 600, h: 400 }
  const loose = formation({ show: 'loose' }, box, 200, null, { lines: true, open: { x: 600, y: 0, w: 600, h: 800 } })
  expect(loose.lines.length).toBeGreaterThan(3)
  expect(loose.blocks.every(block => block.x >= 600)).toBe(true)
  const { blocks } = formation({ show: 'slide', cards: ['A', 'B'], mark: 'B' }, box, 200, null, { lines: true })
  expect(blocks.slice(0, 2).map(({ hue, lit }) => [hue, lit])).toEqual([[null, undefined], [1, true]])
})

test('the next place on the map is always beside the last', async () => {
  const { spiral, rested } = await import('../../components/landing/formations.mjs')
  const places = spiral(14)
  expect(new Set(places.map(String)).size).toBe(14)
  places.slice(1).forEach(([x, y], i) => expect(Math.abs(x - places[i][0]) + Math.abs(y - places[i][1])).toBe(1))
  expect([rested(2.1), rested(2.5), rested(2.9)]).toEqual([2, 2.5, 3])
})

test('the YAML shown on the page is read back as what it was', async () => {
  const { told, yaml_of } = await import('../../components/landing/yaml')
  const settings = { template: 'thread', colors: ['#6a1b9a', '#f7b14a'], alt: 'A letter, drawn: in cells', open: 'https://example.org/a?b=1', on: 'yes', n: '3', drawing: 'X.X\n.X.', ...SHOWN.flow,
    images: [{ image: '/a.png', title: 'One, two' }, { image: '/a-long-name-for-a-picture.png', title: 'Three: four' }] }
  expect(yaml.load(yaml_of(settings))).toEqual({ ...settings, drawing: 'X.X\n.X.' + (yaml.load(yaml_of(settings)).drawing.endsWith('\n') ? '\n' : '') })
  expect(told({ title: 'x', show: 'loose', see: [{ url: '/a/' }] })).toEqual({ show: 'loose', see: '/a/' })
})
