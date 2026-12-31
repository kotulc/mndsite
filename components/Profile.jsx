/** Who the site belongs to (`profile` in mndsite.yaml): a picture, a name, a few words, where else to find them, groups of links,
 *  and pages of the site. It stands in the tree's place beside a page that is alone in its collection (`profile_tree`), and so in the menu on a phone. */
import Link from 'next/link'
import { find_page } from './SectionContext'
import { SiteMark } from './SiteIcon'
import siteConfig from '../site.config'
import siteMeta from '../public/site-meta.json'

// Simple marks, drawn for a 24 by 24 box
const MARKS = {
  mail: 'M3 5h18v14H3V5zm2 3.2V17h14V8.2l-7 5-7-5zM6.2 7l5.8 4.2L17.8 7H6.2z',
  phone: 'M6.6 3 10 6.6 8.2 9.4c1.2 2.8 3.6 5.2 6.4 6.4l2.8-1.8 3.6 3.4c-.6 2.2-2 3.6-4 3.6C9.6 21 3 14.4 3 7c0-2 1.4-3.4 3.6-4z',
  github: 'M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.8c-2.8.6-3.4-1.2-3.4-1.2-.4-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.6 2.4 1.1 2.9.9.1-.7.4-1.1.6-1.4-2.2-.2-4.5-1.1-4.5-4.9 0-1.1.4-2 1-2.7-.1-.2-.4-1.3.1-2.6 0 0 .8-.3 2.7 1a9.5 9.5 0 0 1 5 0c1.9-1.3 2.7-1 2.7-1 .5 1.3.2 2.4.1 2.6.6.7 1 1.6 1 2.7 0 3.8-2.3 4.7-4.6 4.9.4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2z',
  linkedin: 'M3 3h18v18H3V3zm3 7v8h2.6v-8H6zm1.3-3.9a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM10.3 10v8h2.6v-4.2c0-1.2.5-1.9 1.5-1.9s1.3.8 1.3 1.9V18H18v-4.8c0-2.2-1.1-3.4-2.8-3.4-1.2 0-1.9.6-2.3 1.2V10h-2.6z',
  instagram: 'M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7zm5 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm5.3-3.5a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4z',
  facebook: 'M14 22v-8h2.7l.5-3.2H14V8.7c0-.9.4-1.7 1.8-1.7h1.5V4.2S16 4 14.7 4C12 4 10.5 5.6 10.5 8.4v2.4H7.7V14h2.8v8H14z',
  youtube: 'M22 8.2a3 3 0 0 0-2.1-2.1C18 5.6 12 5.6 12 5.6s-6 0-7.9.5A3 3 0 0 0 2 8.2 31 31 0 0 0 1.7 12c0 1.3.1 2.6.3 3.8a3 3 0 0 0 2.1 2.1c1.9.5 7.9.5 7.9.5s6 0 7.9-.5a3 3 0 0 0 2.1-2.1c.2-1.2.3-2.5.3-3.8s-.1-2.6-.3-3.8zM10 15V9l5.2 3L10 15z',
  link: 'M10.6 13.4a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1.7 1.7 1.4 1.4 1.7-1.7a2 2 0 0 1 2.9 2.9l-3 3a2 2 0 0 1-3-.2l-1.6 1.2zm2.8-2.8a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7l1.7-1.7-1.4-1.4-1.7 1.7a2 2 0 0 1-2.9-2.9l3-3a2 2 0 0 1 3 .2l1.6-1.2z',
}

function Mark({ name }) {
  // A site's own icon, by its address, in the colour of the words
  if (/^(\/|https?:)/.test(name)) return <SiteMark icon={name.startsWith('/') ? (process.env.NEXT_PUBLIC_BASE_PATH || '') + name : name} />
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d={MARKS[name] ?? MARKS.link} /></svg>
}


function listed(place) {
  /** A folder of `profile.pages` as its own page and those right in it; a page as itself alone. */
  const root = `/${place}`
  const pages = siteMeta.pages.filter(({ url }) => url.startsWith(`${root}/`) && !url.slice(root.length + 1).includes('/'))
  return { root, name: find_page(root)?.name ?? place, has_page: Boolean(find_page(root)), pages }
}


function Pages({ place }) {
  const { root, name, has_page, pages } = listed(place)
  return <>
    <p className="site-profile-head">{has_page ? <Link href={root}>{name}</Link> : name}</p>
    {pages.length > 0 && <div className="site-profile-rows">{pages.map(({ url, name }) => <Link key={url} href={url}>{name}</Link>)}</div>}
  </>
}


function Rows({ links }) {
  return links.map(({ title, url, icon }) => <Link key={url} href={url}><Mark name={icon} /><span>{title}</span></Link>)
}


// Its rows are no lists: inside the tree a list would be drawn as one of its folders
export default function Profile() {
  const { picture, name, text, email, links, groups, pages } = siteConfig.profile
  const src = picture?.startsWith('/') ? (process.env.NEXT_PUBLIC_BASE_PATH || '') + picture : picture
  return (
    <section className="site-profile" aria-label="Profile">
      {src && <img src={src} alt="" />}
      <div>
        {name && <p className="site-profile-name">{name}</p>}
        {text && <p>{text}</p>}
        {(email || links.length > 0) && <div className="site-profile-rows">
          {email && <a href={`mailto:${email}`}><Mark name="mail" /><span>{email}</span></a>}
          <Rows links={links} />
        </div>}
      </div>
      {groups.map(({ title, url, links }) => <div key={title}>
        <p className="site-profile-head">{url ? <Link href={url}>{title}</Link> : title}</p>
        <div className="site-profile-rows"><Rows links={links} /></div>
      </div>)}
      {pages.map(place => <div key={place}><Pages place={place} /></div>)}
    </section>
  )
}


export function profile_tree(page_map, page) {
  /** The tree beside a page alone in its collection: the profile in place of a list of one, or without one nothing. The page stays known. */
  const said = page_map.find(item => item.kind === 'Meta')?.data[page.name]
  return [{ kind: 'Meta', data: {
    ...(siteConfig.profile && { 'site-profile': { type: 'separator', title: <Profile /> } }),
    [page.name]: { ...(typeof said === 'object' && said), display: 'hidden' },
  } }, page]
}
