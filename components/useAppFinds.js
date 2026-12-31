/** The site's search box, reaching into the app on the page (`layout: app`).
 *
 *  | Message | From | Says |
 *  |---|---|---|
 *  | `mnd:finds`, `mnd:found` | the app | that it can be searched; `{ words, items: [{ id, label, detail, icon }] }`, what it holds of them |
 *  | `mnd:find`, `mnd:pick` | the page | `{ words }` as typed in the site's search box; `{ id }` of the item chosen | */
import { useEffect, useState } from 'react'

const frame = () => document.querySelector('.site-app iframe')?.contentWindow
const tell = message => frame()?.postMessage(message, window.location.origin)


export default function useAppFinds(page, words) {
  /** What the app on `page` holds of the words in the search box, and how to choose one of them; the app follows
   *  what is typed. */
  const [can, setCan] = useState(false)
  const [found, setFound] = useState({ words: '', items: [] })
  useEffect(() => {
    const hear = e => {
      if (e.origin !== window.location.origin || !e.source || e.source !== frame()) return
      if (e.data?.type === 'mnd:finds') setCan(true)
      if (e.data?.type === 'mnd:found' && Array.isArray(e.data.items)) setFound({ words: e.data.words, items: e.data.items.filter(i => typeof i?.id === 'string' && typeof i.label === 'string') })
    }
    window.addEventListener('message', hear)
    return () => { window.removeEventListener('message', hear); setCan(false); setFound({ words: '', items: [] }) }
  }, [page])
  useEffect(() => { if (can) tell({ type: 'mnd:find', words }) }, [can, words])
  return { items: can && words && found.words === words ? found.items : [], pick: id => tell({ type: 'mnd:pick', id }) }
}
