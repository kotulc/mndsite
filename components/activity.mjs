/** What the index of a network says is new (`/api/activity`), as a feed's entries. It is text and web addresses,
 *  never HTML. */
const web = value => typeof value === 'string' && /^https?:\/\//i.test(value)
const text = value => typeof value === 'string' ? value : ''
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`

/** Each kind of news in words: what happened, and more of it where there is more to say. */
const TOLD = {
  joined: e => [`${e.site.title} joined`, `${many(e.count, 'page')} to read.`],
  added: e => [`${many(e.count, 'new page')} on ${e.site.title}`, ''],
  updated: e => [`${many(e.count, 'page')} updated on ${e.site.title}`, ''],
  post: e => [e.title, text(e.summary)],
}


export const known = kind => Object.hasOwn(TOLD, kind)

/** An entry of `/api/activity` as it is shown: its words, where it leads, and, for pages that are new or changed, each of them
 *  (`pages`) and how many more there are. An index that does not list them gives the newest alone. */
export function told(e) {
  const count = Number(e.count) || 1
  const [title, summary] = TOLD[e.kind]({ ...e, count })
  if (e.kind !== 'added' && e.kind !== 'updated') return { title, summary, href: e.url }
  const listed = (Array.isArray(e.pages) ? e.pages : []).filter(p => web(p?.url) && text(p.title)).map(({ url, title }) => ({ url, title }))
  const pages = listed.length ? listed : [{ url: e.url, title: e.title }]
  return { title, summary, href: count > 1 ? e.site.url : e.url, pages, more: Math.max(0, count - pages.length) }
}


export function sites_of(answer) {
  /** The repositories told of (`/api/commits`), each with the commits that can be shown. */
  if (answer?.version !== 1 || !Array.isArray(answer.sites)) return []
  return answer.sites.filter(s => web(s?.url) && web(s.repo) && text(s.title) && Array.isArray(s.commits))
    .map(({ icon, ...s }) => ({ ...s, ...(web(icon) && { icon }), commits: s.commits.filter(c => text(c?.title) && web(c.url) && !Number.isNaN(Date.parse(c.at))) }))
    .filter(s => s.commits.length)
}


let commits
export function network_commits(index) {
  /** The last commits of each site, asked for once; none while the network is out of reach. */
  commits ??= fetch(`${index}api/commits`).then(answer => answer.ok ? answer.json() : null).then(sites_of)
    .catch(() => { commits = null; return [] })
  return commits
}


let asked
export function network_news(index) {
  /** The news from a network's index, asked for once however many pages and lists show it; none while it is out of reach. */
  asked ??= fetch(`${index}api/activity?limit=100`).then(answer => {
    if (!answer.ok) throw new Error(`the index answered ${answer.status}`)
    return answer.json()
  }).then(answer => activity_of(answer, new URL(`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/`, location.origin).href))
    .catch(() => { asked = null; return [] })
  return asked
}


export function activity_of(answer, here = '') {
  /** The news of every site but the one at `here`, whose own posts are in the feed already. */
  if (answer?.version !== 1 || !Array.isArray(answer.activity)) return []
  return answer.activity.filter(e => known(e?.kind) && web(e.url) && text(e.title) && web(e.site?.url) && text(e.site.title) && e.site.url !== here && !Number.isNaN(Date.parse(e.at)))
    .map(e => {
      const { summary, ...said } = told(e)
      return { id: `${e.url}#${e.kind}-${e.at}`, ...said, summary, body: summary, kind: e.kind, date: new Date(e.at).toISOString().slice(0, 10), site: e.site.title, base: e.site.url, ...(web(e.site.icon) && { icon: e.site.icon }), sources: [], facets: [], ...(Array.isArray(e.tags) && { tags: e.tags }), ...(e.kind !== 'post' && { update: true }) }
    })
}
