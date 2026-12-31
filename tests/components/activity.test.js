import { activity_of } from '../../components/activity.mjs'

const site = { title: 'Shop', url: 'https://a.test/shop/' }
const at = '2026-03-02T10:00:00.000Z'
const say = activity => activity_of({ version: 1, activity }, 'https://a.test/')


test('test_what_is_new_is_told_as_entries_of_the_feed', () => {
  const got = say([
    { kind: 'updated', title: 'Prices', url: 'https://a.test/shop/prices/', count: 3, at, site }, { kind: 'updated', title: 'Prices', url: 'https://a.test/shop/prices/', count: 1, at, site },
    { kind: 'post', title: 'We moved', summary: 'To a new street.', url: 'https://a.test/shop/moved/', count: 1, at, site }, { kind: 'joined', title: 'Shop', url: site.url, count: 9, at, site },
  ])
  expect(got.map(e => [e.title, e.date, e.site, !!e.update])).toEqual([['3 pages updated on Shop', '2026-03-02', 'Shop', true], ['1 page updated on Shop', '2026-03-02', 'Shop', true],
    ['We moved', '2026-03-02', 'Shop', false], ['Shop joined', '2026-03-02', 'Shop', true]])
  // Each page it is about, by name; an index that lists none gives the newest
  expect(got.map(e => e.pages && [e.pages.map(p => p.title), e.more])).toEqual([[['Prices'], 2], [['Prices'], 0], undefined, undefined])
  const pages = ['One', 'Two'].map(title => ({ title, url: `https://a.test/shop/${title}/` }))
  expect(say([{ kind: 'added', title: 'One', url: 'https://a.test/shop/One/', count: 2, at, site, pages: [...pages, { title: 'Bad', url: 'javascript:1' }] }])[0]).toMatchObject({ pages, more: 0, href: site.url })
})

test('test_the_sites_own_news_and_what_does_not_read_are_left_out', () => {
  const good = { kind: 'post', title: 'One', url: 'https://a.test/one/', count: 1, at, site }
  expect(say([{ ...good, site: { title: 'Us', url: 'https://a.test/' } }, { ...good, url: 'javascript:alert(1)' }, { ...good, kind: 'constructor' }, { ...good, at: 'soon' }, null])).toEqual([])
  expect(activity_of(null)).toEqual([])
})
