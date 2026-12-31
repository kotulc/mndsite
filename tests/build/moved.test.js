const fs = require('fs')
const os = require('os')
const path = require('path')
const { old_addresses, write_moved } = require('../../scripts/moved')


describe('moved pages', () => {
  let out
  beforeEach(() => { out = fs.mkdtempSync(path.join(os.tmpdir(), 'moved-')) })
  afterEach(() => fs.rmSync(out, { recursive: true, force: true }))

  test('an old address sends its readers on, under any prefix', () => {
    write_moved(out, [...old_addresses({ moved_from: '/how-it-fits/' }, '/concepts'), ...old_addresses({ moved_from: ['a/b'] }, '/')])
    expect(fs.readFileSync(path.join(out, 'how-it-fits/index.html'), 'utf8')).toContain('url=../concepts/"')
    expect(fs.readFileSync(path.join(out, 'a/b/index.html'), 'utf8')).toContain('url=../../"')
  })

  test('it never replaces a page, or leaves the site', () => {
    write_moved(out, [['old', '/new']])
    expect(() => write_moved(out, [['old', '/new']])).toThrow('a page of its own')
    for (const moved_from of ['../up', '/', 'a//b', '"><script>']) expect(() => old_addresses({ moved_from }, '/x')).toThrow('moved_from')
  })
})
