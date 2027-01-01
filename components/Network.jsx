/** The network the site belongs to (a `network` block): its projects, what is new on them, or their
 *  charts, asked of the index in the reader's browser, so the list is today's without a new build. A
 *  site in no network shows nothing. What the index answers is text and web addresses, never HTML. */
import { useEffect, useState } from 'react'
import siteConfig from '../site.config'
import { known, told } from './activity.mjs'
import NewsPages from './NewsPages'

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''
const index = () => siteConfig.network || ''

const USUAL = { projects: 24, activity: 10, charts: 24 }
const FROM = { projects: 'network', activity: 'activity', charts: 'charts' }
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`

const web = value => typeof value === 'string' && /^https?:\/\//i.test(value)
const text = value => typeof value === 'string' ? value : ''
const day = at => new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })


function rows_of(show, answer, { kind, limit }) {
  /** The answer's rows with what they need to be shown. */
  if (answer?.version !== 1) throw new Error('version')
  const rows = answer[show === 'projects' ? 'sites' : show]
  if (!Array.isArray(rows)) throw new Error('rows')
  return rows.filter(r => web(r?.url) && text(r.title) && (show === 'projects' ? !kind || r.kind === kind : web(r.site?.url) && text(r.site.title) && (show !== 'activity' || known(r.kind))))
    .slice(0, limit)
}


function Project({ title, description, url, app, pages, updated }) {
  return <li className="site-network-card">
    <a href={url}>{title}</a>
    {text(description) && <p>{description}</p>}
    <p className="site-network-dim">
      {updated ? `${many(pages, 'page')} · changed ${day(updated)}` : 'New here'}
      {web(app) && app !== url && <> · <a href={app}>Open the app</a></>}
    </p>
  </li>
}


function News(entry) {
  const { kind, at, site } = entry
  const { title, summary, href, pages, more } = told(entry)
  return <li>
    <a href={href}>{title}</a>
    {summary && <p>{summary}</p>}
    {pages && <NewsPages {...{ kind, pages, more }} />}
    <p className="site-network-dim">{kind === 'post' && `${site.title} · `}{day(at)}</p>
  </li>
}


function Chart({ title, text: line, url, page, site, play }) {
  // Played by this site's player where the block names one, else on the page that holds it
  const to = play ? `${BASE}${play.replace(/\/*$/, '/')}?deck=${encodeURIComponent(url)}` : web(page) ? page : site.url
  return <li className="site-network-card">
    <a href={to}>{title}</a>
    {text(line) && <p>{line}</p>}
    <p className="site-network-dim"><a href={web(page) ? page : site.url}>{site.title}</a></p>
  </li>
}

const ROW = { projects: Project, activity: News, charts: Chart }
const NONE = { projects: 'No projects yet.', activity: 'Nothing new yet.', charts: 'No charts yet.' }


function Lists({ show, limit, kind, play }) {
  const [state, setState] = useState({})

  useEffect(() => {
    const stop = new AbortController()
    const most = Number(limit) || USUAL[show]
    fetch(new URL(`${index()}api/${FROM[show]}?limit=${most}`, location.origin), { credentials: 'same-origin', signal: stop.signal })
      .then(r => r.ok ? r.json() : Promise.reject(new Error(r.status)))
      .then(answer => setState({ rows: rows_of(show, answer, { kind, limit: most }), ...(show === 'projects' && { explorer: web(answer.explorer) && answer.explorer, contents: web(answer.contents) && answer.contents }) }))
      .catch(() => { if (!stop.signal.aborted) setState({ failed: true }) })
    return () => stop.abort()
  }, [show, limit, kind])

  const { rows, failed, explorer, contents } = state
  if (failed) return <p className="site-network-dim" role="status">The network could not be reached. Try again in a while.</p>
  if (!rows) return <p className="site-network-dim" aria-busy="true">Asking the network…</p>
  if (!rows.length) return <p className="site-network-dim">{NONE[show]}</p>
  const Row = ROW[show]
  return <>
    <ul className={`site-network site-network-${show}`}>{rows.map((r, i) => <Row key={`${r.url} ${i}`} {...r} play={play} />)}</ul>
    {(explorer || contents) && <p className="site-network-more">
      {explorer && <a href={explorer}>Explore the network as a diagram</a>}{contents && <a href={contents}>Explore all its pages and media</a>}</p>}
  </>
}


export default function Network({ items: [{ title, ...item }] }) {
  // Its title goes with it: a site in no network shows neither
  if (!index()) return null
  return <section className="site-network-block" aria-label={title}>
    {title && <h2>{title}</h2>}
    <Lists {...item} />
  </section>
}
