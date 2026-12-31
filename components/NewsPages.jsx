/** The pages a piece of news is about, each a chip that leads to it: a new one filled with the accent, a changed one grey. */
export default function NewsPages({ kind, pages, more }) {
  return <ul className="news-pages">
    {pages.map(p => <li key={p.url}><a className={`mnd-chip chip ${kind === 'added' ? 'chip-tint' : 'chip-tag'}`} href={p.url}>{p.title}</a></li>)}
    {more > 0 && <li>{more} more</li>}
  </ul>
}
