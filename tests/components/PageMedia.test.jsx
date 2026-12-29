import { media_in } from '../../components/PageMedia'
import { news_about } from '../../components/PageActivity'

jest.mock('../../site.config', () => ({}), { virtual: true })
jest.mock('../../public/site-meta.json', () => ({}), { virtual: true })


test('a page is read for what it shows, in order, each thing once', () => {
  document.body.innerHTML = `<main>
    <img alt="A chart of sales"><img alt="">
    <div class="site-deck"><h2>The tour</h2><img alt="Inside the deck"></div>
    <figure data-media="diagram" data-title="How it works"><svg class="inline-svg"></svg></figure>
    <p><a href="/files/data.csv?x=1">The numbers</a> <a href="/guide/">A page</a></p>
  </main>`
  expect(media_in(document.querySelector('main')).map(({ kind, name }) => [kind, name])).toEqual([
    ['image', 'A chart of sales'], ['presentation', 'The tour'], ['diagram', 'How it works'], ['file', 'The numbers'],
  ])
})

test('news is of the site a page is named after, else of those it links to', () => {
  const all = [{ site: 'MndMap', base: 'https://x.test/mndmap/' }, { site: 'Other', base: 'https://x.test/other/' }]
  const sites = page => news_about(all, page).map(e => e.site)
  expect(sites({ name: 'MndMap', links: ['https://x.test/other/a/'] })).toEqual(['MndMap'])
  expect(sites({ name: 'A study', links: ['https://x.test/other/a/'] })).toEqual(['Other'])
  expect(sites({ name: 'Alone' })).toEqual([])
})
