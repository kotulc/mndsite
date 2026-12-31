/** **Notebook**: each section is a cell. Its own settings are typed in, run, and what comes out is its words and what they draw. */
import { useEffect, useRef, useState } from 'react'
import Words from './Words'
import { Visual } from './Visual'
import { told, yaml_of } from './yaml'
import { calm_query, useRows } from './shared'
import styles from './landing.module.css'

const TYPED = 1100   // milliseconds for a whole cell, however long


function Code({ text, shown }) {
  /** YAML with its keys told apart, `shown` letters of it so far. All of it is there from the start, to hold its height. */
  let at = 0
  return <pre><code>{text.split('\n').map((line, i) => {
    const [, key = '', rest = line] = /^(\s*(?:- )?[^\s:'\"-][^:]*:)((?:\s.*)?)$/.exec(line) ?? []
    const start = at
    at += line.length + 1
    const cut = Math.max(0, shown - start)
    return <span key={i}>
      <b>{key.slice(0, cut)}</b>{rest.slice(0, Math.max(0, cut - key.length))}
      {cut <= line.length && shown >= start && <i className={styles.caret} />}
      <span aria-hidden={cut < line.length || undefined} className={styles.unsaid}>{line.slice(cut)}</span>{'\n'}
    </span>
  })}</code></pre>
}


function Cell({ part, i, text, options }) {
  const cell = useRef(null)
  const [shown, setShown] = useState(Infinity)
  useEffect(() => {
    if (calm_query().matches || cell.current.getBoundingClientRect().bottom < 0) return
    setShown(-1)
    let frame = 0
    const seen = new IntersectionObserver(entries => {
      if (!entries.at(-1).isIntersecting) return
      seen.disconnect()
      const start = performance.now()
      const type = now => {
        const t = (now - start) / Math.min(TYPED, 400 + text.length * 14)
        setShown(t < 1 ? Math.floor(t * text.length) : Infinity)
        if (t < 1) frame = requestAnimationFrame(type)
      }
      frame = requestAnimationFrame(type)
    }, { rootMargin: '0px 0px -22% 0px' })
    seen.observe(cell.current)
    return () => { seen.disconnect(); cancelAnimationFrame(frame) }
  }, [text])
  const done = shown === Infinity
  return (
    <section data-scene={i} className={styles.cell} data-done={done || undefined}>
      <div className={styles.input} ref={cell}><span>[{done ? i + 1 : shown < 0 ? ' ' : '*'}]</span><Code text={text} shown={shown} /></div>
      <div className={styles.output}>
        <Words part={part} />
        {part.section.show && (done ? <Visual item={part.section} options={options} /> : <div className={styles.visual} />)}
      </div>
    </section>
  )
}


export default function Notebook({ parts, options, api }) {
  const root = useRef(null)
  useRows(root, api)
  const { switch: _, ...page } = options
  return (
    <div className={styles.notebook} ref={root} style={{ '--pace': options.pace }}>
      {parts.map((part, i) => {
        const section = told(part.section)
        const text = i ? yaml_of(Object.keys(section).length ? section : { show: 'words' }) : yaml_of({ landing: page, ...section })
        return <Cell key={i} {...{ part, i, text, options }} />
      })}
    </div>
  )
}
