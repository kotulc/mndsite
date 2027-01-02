const { block_markup, decks_in, without_blocks } = require('../../scripts/blocks')

const at = name => `../components/${name}`
const page = (kind, text) => `# Hi\n\n\`\`\`${kind}\n${text}\n\`\`\`\n\nAfter\n`


test('test_a_stage_and_a_stack_become_their_components', () => {
  const one = block_markup(page('stage', '- { title: One, open: /one/app/, docs: /one/ }'), 'a.md', at)
  expect(one).toContain('import SiteStage from "../components/Stage"')
  expect(one).toContain('<SiteStage items={[{"title":"One","open":"/one/app/","docs":"/one/"}]} />')
  expect(one).toContain('After')
  expect(block_markup(page('stage', 'pages: /projects/'), 'a.md', at)).toContain('<SiteStage pages={"/projects/"} />')
  expect(block_markup(page('grid', 'pages: /projects/'), 'a.md', at)).toContain('<SiteGrid pages={"/projects/"} />')
  expect(block_markup(page('grid', '- { title: One, learn: /one/ }'), 'a.md', at)).toContain('<SiteGrid items=')
  expect(block_markup(page('stack', 'deck: /_assets/a.md'), 'a.md', at)).toContain('<SiteStack items={[{"deck":"/_assets/a.md"}]} />')
})

test('test_a_block_may_show_its_source_too', () => {
  const both = block_markup(page('stack source', 'deck: /_assets/a.md'), 'a.md', at)
  expect(both).toContain('<SiteStack items={[{"deck":"/_assets/a.md"}]} />\n\n~~~~~md\n```stack\ndeck: /_assets/a.md\n```\n~~~~~')
  expect(without_blocks(page('stack source', 'deck: /a.md'))).toMatch(/^# Hi\n+After\n$/)
  expect(decks_in(page('stack source', 'deck: /a.md'), 'a.md')).toEqual([{ deck: '/a.md' }])
})

test('test_a_page_without_blocks_and_an_example_of_one_stay_as_written', () => {
  const plain = '# Hi\n\n```js\nstage\n```\n'
  const example = '````md\n```stack\ndeck: /a.md\n```\n````\n'
  expect(block_markup(plain, 'a.md', at)).toBe(plain)
  expect(block_markup(example, 'a.md', at)).toBe(example)
})

test('test_a_block_that_does_not_read_names_its_page', () => {
  const bad = (kind, text) => () => block_markup(page(kind, text), 'a.md', at)
  expect(bad('stage', '- title: One')).toThrow("a.md: a stage block needs 'open' or 'learn' or 'docs'")
  expect(bad('stack', '{ deck: /a.md, pages: /b/ }')).toThrow("needs 'deck' or 'pages'")
  expect(bad('stack', '{ deck: /a.md, colour: red }')).toThrow("has no 'colour'")
  expect(bad('stack', 'a: [')).toThrow('does not read')
})

test('test_a_network_block_shows_one_of_its_lists', () => {
  expect(block_markup(page('network', 'show: charts\nplay: /play/'), 'a.md', at)).toContain('<SiteNetwork items={[{"show":"charts","play":"/play/"}]} />')
  expect(() => block_markup(page('network', 'show: people'), 'a.md', at)).toThrow("has 'show: people', which can be projects, members, activity, charts")
  expect(without_blocks(page('network', 'show: charts'))).toMatch(/^# Hi\n+After\n$/)
})

test('test_blocks_are_left_out_of_search', () => {
  expect(without_blocks(page('stack', 'deck: /a.md'))).toMatch(/^# Hi\n+After\n$/)
})

test('test_a_video_a_comparison_and_a_form', () => {
  expect(block_markup(page('video', 'url: https://youtu.be/abc'), 'a.md', at)).toContain('<SiteVideo items={[{"url":"https://youtu.be/abc"}]} />')
  expect(block_markup(page('compare', '{ before: /a.png, after: /b.png, names: [2020, Now] }'), 'a.md', at)).toContain('"names":["2020","Now"]')
  expect(block_markup(page('form', '{ to: me@a.test, fields: [Name, { name: Message, type: long }] }'), 'a.md', at)).toContain('"fields":[{"name":"Name"},{"name":"Message","type":"long"}]')
  const bad = (kind, text) => () => block_markup(page(kind, text), 'a.md', at)
  expect(bad('compare', 'before: /a.png')).toThrow("needs 'after'")
  expect(bad('video', 'url: "javascript:alert(1)"')).toThrow('no web address')
  expect(bad('form', 'to: nobody')).toThrow('no email address')
  expect(bad('form', '{ to: me@a.test, fields: [{ name: A, type: colour }] }')).toThrow("a 'type' of")
  expect(without_blocks(page('compare', '{ before: /a.png, after: /b.png }'))).toMatch(/^# Hi\n+After\n$/)
})
