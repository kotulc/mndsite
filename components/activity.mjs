/** What the index of a network says is new (`/api/activity`), as a feed's entries. It is text and web addresses,
 *  never HTML. */
const web = value => typeof value === 'string' && /^https?:\/\//i.test(value)
const text = value => typeof value === 'string' ? value : ''
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`

/** What each kind of news is, in words. */
export const NEWS = { joined: () => 'joined', added: e => many(e.count, 'new page'), updated: e => `${many(e.count, 'page')} updated`, post: () => 'posted' }

const TOLD = {
  joined: e => [`${e.site.title} joined`, `${many(e.count, 'page')} to read.`],
  added: e => e.count > 1 ? [`${e.count} new pages on ${e.site.title}`, `The first is ${e.title}.`] : [e.title, `A new page on ${e.site.title}.`],
  updated: e => e.count > 1 ? [`${e.count} pages updated on ${e.site.title}`, `The latest is ${e.title}.`] : [`${e.title} updated`, `A change to this page on ${e.site.title}.`],
  post: e => [e.title, text(e.summary)],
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
  return answer.activity.filter(e => Object.hasOwn(TOLD, e?.kind) && web(e.url) && text(e.title) && web(e.site?.url) && text(e.site.title) && e.site.url !== here && !Number.isNaN(Date.parse(e.at)))
    .map(e => {
      const [title, summary] = TOLD[e.kind]({ ...e, count: Number(e.count) || 1 })
      return { id: `${e.url}#${e.kind}-${e.at}`, title, summary, body: summary, date: new Date(e.at).toISOString().slice(0, 10), href: e.url, site: e.site.title, base: e.site.url, sources: [], facets: [], ...(e.kind !== 'post' && { update: true }) }
    })
}
