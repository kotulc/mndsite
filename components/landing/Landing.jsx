/**
 * A landing page written in Markdown and drawn by one of the built-in templates (`landing` in its frontmatter, docs/customize/landing.md).
 * Each `##` is a section: its words, and in its `section` block what it shows. A template says how one goes from section to
 * section; what a section shows is drawn the same in all of them, so any can be tried on the same page. The last sections may be
 * `wide`: they stand under all that moves, the same in every template, and hold what the page's Markdown puts there.
 */
import { Children, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import Backdrop from './Backdrop'
import Bar, { Pause } from './Bar'
import Words, { lined } from './Words'
import { Visual } from './Visual'
import { Paused } from './shared'
import styles from './landing.module.css'

const TEMPLATES = {
  morph: dynamic(() => import('./Morph')),
  thread: dynamic(() => import('./Thread')),
  journey: dynamic(() => import('./Journey')),
  map: dynamic(() => import('./Map')),
  matrix: dynamic(() => import('./Matrix')),
  depth: dynamic(() => import('./Depth')),
  statement: dynamic(() => import('./Statement')),
  notebook: dynamic(() => import('./Notebook')),
}
export const USUAL = { template: 'morph', switch: false, colors: 'accent', look: 'blocks', backdrop: 'lattice', type: 'plain', pace: 1, blocks: 360 }
const TRIED = ['template', 'colors', 'look', 'backdrop', 'type', 'pace']


export default function Landing({ page, sections, children }) {
  const [tried, setTried] = useState({})
  const [paused, setPaused] = useState(false)
  const options = useMemo(() => ({ ...USUAL, ...page.landing, ...tried }), [page.landing, tried])
  const [parts, bands] = useMemo(() => {
    const words = Children.toArray(children)
    const opening = sections.findIndex(section => section.title)
    const all = sections.map((section, i) => ({ section, words: lined(words[i]), opening: i === opening }))
    return [all.filter(part => !part.section.wide), all.filter(part => part.section.wide)]
  }, [sections, children])
  const moving = useMemo(() => parts.map(part => part.section), [parts])

  // How to go to a section, as the template on the page has it; one that has just come goes to where the last one was
  const pending = useRef(null)
  const api = useMemo(() => {
    let now = { where: () => 0, go() {} }
    return { get current() { return now }, set current(next) { now = next; if (pending.current != null) { const to = pending.current; pending.current = null; requestAnimationFrame(() => now.go(to, 'instant')) } } }
  }, [])
  const names = options.switch === true ? Object.keys(TEMPLATES) : options.switch || []

  useEffect(() => {
    // What is tried is kept in the address, so that it can be sent, and a reload keeps it
    const said = new URLSearchParams(window.location.search)
    const got = Object.fromEntries(TRIED.filter(key => said.has(key)).map(key => [key, key === 'pace' ? Number(said.get(key)) || 1 : said.get(key)]))
    if (names.length && Object.keys(got).length && (!got.template || TEMPLATES[got.template])) setTried(got)
    // An address that names a section: a pinned template has them all in one place, so the browser alone would not find it
    const named = () => {
      const at = window.location.hash && document.getElementById(decodeURIComponent(window.location.hash.slice(1)))?.closest('[data-scene]')
      return at ? Number(at.dataset.scene) : null
    }
    const to_hash = () => { const to = named(); if (to !== null) requestAnimationFrame(() => api.current.go(to, 'instant')) }
    if (got.template && got.template !== options.template) pending.current = named()
    else to_hash()
    window.addEventListener('hashchange', to_hash)
    return () => window.removeEventListener('hashchange', to_hash)
  }, [])

  const attempt = useCallback(change => {
    if (change.template) pending.current = Math.round(api.current.where())
    setTried(had => {
      const next = { ...had, ...change }
      const url = new URL(window.location.href)
      for (const [key, value] of Object.entries(next)) url.searchParams.set(key, value)
      window.history.replaceState(window.history.state, '', url)
      return next
    })
  }, [])

  const Template = TEMPLATES[options.template]
  return (
    <Paused.Provider value={paused}>
      <div className={styles.landing} data-template={options.template} data-type={options.type}>
        <noscript><style>{`.${styles.visual} .${styles.overlay}{opacity:1;visibility:visible;inset:0}.${styles.bar},.${styles.pause}{display:none}`}</style></noscript>
        <Backdrop kind={options.backdrop} colors={options.colors} />
        <Template key={options.template} parts={parts} options={options} api={api} />
        {bands.map((part, i) => (
          <section key={i} className={styles.band}><Words part={part} />{part.section.show && <Visual item={part.section} options={options} />}</section>
        ))}
        {names.length ? <Bar {...{ names, options, sections: moving, api, attempt, paused, setPaused }} /> : <Pause alone {...{ paused, setPaused }} />}
      </div>
    </Paused.Provider>
  )
}
