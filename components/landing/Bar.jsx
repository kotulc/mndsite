/** The bar over a landing page with `landing.switch`: its templates, to try on the same words, and the YAML of what is on the page. */
import { useEffect, useState } from 'react'
import { told, yaml_of } from './yaml'
import styles from './landing.module.css'

const LOOKS = {
  colors: ['accent', 'mono', 'identity', 'plasma', 'viridis', 'ember'],
  look: ['blocks', 'lines'],
  backdrop: ['none', 'lattice', 'grid', 'field'],
  type: ['plain', 'mono', 'serif'],
  pace: [.7, 1, 1.5],
}


export function Pause({ paused, setPaused, alone }) {
  return (
    <button type="button" className={`mnd-tool ${alone ? styles.pause : ''}`} aria-pressed={paused} aria-label="Pause the animation"
      title={paused ? 'Resume the animation' : 'Pause the animation'} onClick={() => setPaused(!paused)}>
      <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">{paused ? <path d="M4 2.5v11l9-5.5z" /> : <path d="M4 3h3v10H4zM9 3h3v10H9z" />}</svg>
    </button>
  )
}


function Copied({ name, where, text }) {
  const [done, setDone] = useState(false)
  const copy = () => navigator.clipboard.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1500) })
  return (
    <section>
      <header><b>{name}</b><small>{where}</small><button type="button" onClick={copy}>{done ? 'Copied' : 'Copy'}</button></header>
      <pre tabIndex={0}>{text}</pre>
    </section>
  )
}


export default function Bar({ names, options, sections, api, attempt, paused, setPaused }) {
  const [open, setOpen] = useState(false)
  const [on, setOn] = useState(0)
  useEffect(() => {
    if (!open) return
    const look = () => setOn(Math.max(0, Math.min(sections.length - 1, Math.round(api.current.where()))))
    const close = event => { if (event.key === 'Escape') setOpen(false) }
    look()
    window.addEventListener('scroll', look, { passive: true })
    window.addEventListener('keydown', close)
    return () => { window.removeEventListener('scroll', look); window.removeEventListener('keydown', close) }
  }, [open, options.template])

  const { switch: _, ...page } = options
  const section = told(sections[on])
  return (
    <aside className={styles.bar} aria-label="Try the templates">
      {open && <div className={styles.panel}>
        <div className={styles.looks}>{Object.entries(LOOKS).map(([key, values]) => (
          <fieldset key={key}><legend>{key}</legend>{values.map(value => (
            <button key={value} type="button" aria-pressed={options[key] === value} onClick={() => attempt({ [key]: value })}>{value}</button>
          ))}</fieldset>
        ))}</div>
        <Copied name="This page" where="in its frontmatter" text={yaml_of({ landing: page })} />
        <Copied name={sections[on].title || 'This section'} where="under its heading" text={Object.keys(section).length ? `\`\`\`section\n${yaml_of(section)}\n\`\`\`` : 'Words alone'} />
      </div>}
      <div className={styles.row}>
        <div className={styles.names}>{names.map(name => (
          <button key={name} type="button" aria-pressed={options.template === name} onClick={() => attempt({ template: name })}>{name}</button>
        ))}</div>
        <select aria-label="Template" value={options.template} onChange={event => attempt({ template: event.target.value })}>{names.map(name => <option key={name}>{name}</option>)}</select>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>Settings</button>
        <Pause {...{ paused, setPaused }} />
      </div>
    </aside>
  )
}
