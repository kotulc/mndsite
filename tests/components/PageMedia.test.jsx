import { media_in } from '../../components/PageMedia'
import { by_site } from '../../components/PageActivity'

jest.mock('../../site.config', () => ({}), { virtual: true })
jest.mock('../../public/site-meta.json', () => ({ pages: [] }), { virtual: true })


test('a page is read for what it shows, in order, each thing once', () => {
  document.body.innerHTML = `<main>
    <img alt="A chart of sales"><img alt="">
    <div class="site-deck"><h2>The tour</h2><img alt="Inside the deck"></div>
    <section class="page-contents-panel"><a href="/files/other.csv">A row of this very list</a></section>
    <figure data-media="diagram" data-title="How it works"><svg class="inline-svg"></svg></figure>
    <p><a href="/files/data.csv?x=1">The numbers</a> <a href="/guide/">A page</a></p>
  </main>`
  expect(media_in(document.querySelector('main')).map(({ kind, name }) => [kind, name])).toEqual([
    ['image', 'A chart of sales'], ['presentation', 'The tour'], ['diagram', 'How it works'], ['file', 'The numbers'],
  ])
})

test('activity is the newest of each site, newest first', () => {
  const news = [['a', '2026-01-02'], ['b', '2026-01-05'], ['a', '2026-01-09'], ['c', '2026-01-01']].map(([base, date]) => ({ base, date }))
  expect(by_site(news).map(e => `${e.base} ${e.date}`)).toEqual(['a 2026-01-09', 'b 2026-01-05', 'c 2026-01-01'])
  expect(by_site(news, 1)).toHaveLength(1)
})
