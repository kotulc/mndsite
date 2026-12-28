/** An app's own bar, drawn in the ribbon (`layout: app`): the app says what is in it as data, never
 *  markup, and is told what is pressed, so every app's controls look the same.
 *
 *  | Message | From | Says |
 *  |---|---|---|
 *  | `mnd:bar` | the app | `{ title, rename, detail, trail: [{ id, label }], tools: [{ id, label, icon, grid, pressed, disabled, group }] }` |
 *  | `mnd:press` | the page | `{ id }` of a tool or a step of the trail |
 *  | `mnd:rename` | the page | `{ title }` as typed |
 *  | `mnd:bar-taken` | the page | `{ taken }`: whether the ribbon has room for the bar, or the app draws its own | */
import { useEffect, useState } from 'react'
import siteConfig from '../site.config'

// Where the ribbon has room for an app's bar: any width when it has no links, else a wide window
export const ROOM = siteConfig.display.ribbon === 'app' ? 'all' : '(min-width: 1200px)'

const frame = () => document.querySelector('.site-app iframe')?.contentWindow
export const tell = message => frame()?.postMessage(message, window.location.origin)


export function useAppBar(page) {
  /** The bar of the app on `page`, where there is one and room for it. */
  const [bar, setBar] = useState()
  const [room, setRoom] = useState(false)

  useEffect(() => {
    const wide = window.matchMedia(ROOM)
    const size = () => { setRoom(wide.matches); tell({ type: 'mnd:bar-taken', taken: wide.matches }) }
    const hear = e => {
      if (e.origin !== window.location.origin || e.data?.type !== 'mnd:bar' || e.source !== frame()) return
      setBar(e.data)
      size()
    }
    size()
    wide.addEventListener('change', size)
    window.addEventListener('message', hear)
    return () => { wide.removeEventListener('change', size); window.removeEventListener('message', hear) }
  }, [])
  useEffect(() => () => setBar(undefined), [page])

  return room ? bar : undefined
}


export function AppTitle({ title, rename, detail, trail = [] }) {
  const keep = e => {
    const typed = e.currentTarget.value.trim()
    if (typed && typed !== title) tell({ type: 'mnd:rename', title: typed })
    else e.currentTarget.value = title
  }
  const press = e => {
    if (e.nativeEvent.isComposing || !['Enter', 'Escape'].includes(e.key)) return
    if (e.key === 'Escape') e.currentTarget.value = title
    e.currentTarget.blur()
  }
  return (
    <div className="site-app-title">
      {/* The words behind the field give it its width */}
      {rename ? <label data-words={title} title="Rename">
        <input key={title} defaultValue={title} size={1} aria-label="Title" spellCheck={false} onBlur={keep} onKeyDown={press}
          onInput={e => { e.currentTarget.parentNode.dataset.words = e.currentTarget.value }} />
      </label> : <b>{title}</b>}
      {trail.map(({ id, label }) => id ? <button key={label} type="button" onClick={() => tell({ type: 'mnd:press', id })}>{label}</button>
        : <span key={label} aria-current="location">{label}</span>)}
      {detail && <small>{detail}</small>}
    </div>
  )
}


export function AppTools({ tools = [] }) {
  return (
    <div className="site-app-tools" role="toolbar" aria-label="App controls">
      {tools.map(({ id, label, icon, grid = 24, pressed, disabled, group }) => icon ? (
        <button key={id} type="button" title={label} aria-label={label} aria-pressed={pressed} disabled={disabled} data-group={group || undefined}
          onClick={() => tell({ type: 'mnd:press', id })}>
          <svg viewBox={`0 0 ${grid} ${grid}`} width="17" height="17" fill="none" stroke="currentColor" strokeWidth={grid / 15}
            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icon} /></svg>
        </button>
      ) : <span key={id}>{label}</span>)}
    </div>
  )
}
