/** The network the site belongs to (a `network` block): its projects, its members with the latest of each, what is new on them, or their
 *  charts, asked of the index in the reader's browser, so the list is today's without a new build. A
 *  site in no network shows nothing. What the index answers is text and web addresses, never HTML. */
import { useEffect, useState } from 'react'
import siteConfig from '../site.config'
import { known, told } from './activity.mjs'
import NewsPages from './NewsPages'
import { SiteMark } from './SiteIcon'

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''
const index = () => siteConfig.network || ''

const USUAL = { projects: 24, members: 100, activity: 10, charts: 24 }
const FROM = { projects: 'network', members: 'network', activity: 'activity', charts: 'charts' }
const SITES = ['projects', 'members']
// How much of each member's news is shown
const LATEST = 3
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`

const web = value => typeof value === 'string' && /^https?:\/\//i.test(value)
const text = value => typeof value === 'string' ? value : ''
const day = at => new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })


function rows_of(show, answer, { kind, limit }) {
  /** The answer's rows with what they need to be shown. */
  if (answer?.version !== 1) throw new Error('version')
  const rows = answer[SITES.includes(show) ? 'sites' : show]
  if (!Array.isArray(rows)) throw new Error('rows')
  return rows.filter(r => web(r?.url) && text(r.title) && (SITES.includes(show) ? !kind || r.kind === kind : web(r.site?.url) && text(r.site.title) && (show !== 'activity' || known(r.kind))))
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


function Member({ title, description, url, app, icon, pages, updated, news }) {
  /** A member site and the latest on it, its posts before the pages it changed. */
  const latest = [...news.filter(e => e.kind === 'post'), ...news.filter(e => e.kind !== 'post')].slice(0, LATEST).sort((a, b) => b.at.localeCompare(a.at))
  return <li className="site-network-card site-network-member">
    <a href={url}><SiteMark icon={web(icon) ? icon : undefined} name={title} size={22} />{title}</a>
    {text(description) && <p>{description}</p>}
    {latest.length > 0 && <ul>{latest.map(entry => <li key={`${entry.url} ${entry.at}`}>
      <a href={told(entry).href}>{Number(entry.count) === 1 && entry.kind !== 'joined' ? entry.title : told(entry).title.replace(` on ${title}`, '').replace(`${title} joined`, 'Joined')}</a>
      <time dateTime={entry.at}>{day(entry.at)}</time>
    </li>)}</ul>}
    <p className="site-network-dim">{many(pages, 'page')}{updated && ` · changed ${day(updated)}`}{web(app) && app !== url && <> · <a href={app}>Open the app</a></>}</p>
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

const ROW = { projects: Project, members: Member, activity: News, charts: Chart }
const NONE = { projects: 'No projects yet.', members: 'No sites yet.', activity: 'Nothing new yet.', charts: 'No charts yet.' }


function Lists({ show, limit, kind, play }) {
  const [state, setState] = useState({})

  useEffect(() => {
    const stop = new AbortController()
    const most = Number(limit) || USUAL[show]
    const ask = (name, limit) => fetch(new URL(`${index()}api/${name}?limit=${limit}`, location.origin), { credentials: 'same-origin', signal: stop.signal })
      .then(r => r.ok ? r.json() : Promise.reject(new Error(r.status)))
    // The sites stand without their news
    const news = show === 'members' ? ask('activity', 100).then(answer => rows_of('activity', answer, { limit: 100 })).catch(() => []) : []
    Promise.all([ask(FROM[show], most), news])
      .then(([answer, latest]) => setState({ rows: rows_of(show, answer, { kind, limit: most }).map(row => show === 'members' ? { ...row, news: latest.filter(e => e.site.url === row.url) } : row), explorer: SITES.includes(show) && web(answer.explorer) && answer.explorer }))
      .catch(() => { if (!stop.signal.aborted) setState({ failed: true }) })
    return () => stop.abort()
  }, [show, limit, kind])

  const { rows, failed, explorer } = state
  if (failed) return <p className="site-network-dim" role="status">The network could not be reached. Try again in a while.</p>
  if (!rows) return <p className="site-network-dim" aria-busy="true">Asking the network…</p>
  if (!rows.length) return <p className="site-network-dim">{NONE[show]}</p>
  const Row = ROW[show]
  return <>
    <ul className={`site-network site-network-${show}`}>{rows.map((r, i) => <Row key={`${r.url} ${i}`} {...r} play={play} />)}</ul>
    {explorer && <p className="site-network-more"><a href={explorer}>Explore the network as a diagram</a></p>}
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
