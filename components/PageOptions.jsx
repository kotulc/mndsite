/** What there is to do with a page, at the top right of it: what is said of it, what its list is narrowed by, and the page as a
 *  file. Beside the title where there is no sidebar. */
import { useEffect, useRef, useState } from 'react'

const ICONS = {
  info: 'M12 3.500a8.500 8.500 0 1 0 0 17a8.500 8.500 0 1 0 0-17zM12 11v5.500M12 7.750v.01',
  filter: 'M4 6h16M7 12h10M10.500 18h3',
  save: 'M12 4v11M7.500 11l4.500 4.500l4.500-4.500M4.500 19.500h15',
}
const NAMES = { info: 'Info', filter: 'Filter' }
const SAYS = { info: 'About this page', filter: 'Narrow the list' }


function Icon({ name }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>
}


function Save() {
  /** The page as a PDF, by the browser's own print, or as slides. What makes the slides is loaded when it is asked for. */
  const [open, set_open] = useState(false)
  const [said, set_said] = useState('')
  const box = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const away = event => { if (!box.current?.contains(event.target)) set_open(false) }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])

  function print() {
    set_open(false)
    window.print()
  }

  async function slides() {
    set_said('Making the slides…')
    try {
      const { save_slides } = await import('./pageSlides')
      await save_slides(document.querySelector('article main'))
      set_said('')
      set_open(false)
    } catch { set_said('The slides could not be made.') }
  }

  function press(event) {
    if (event.key !== 'Escape' || !open) return
    event.stopPropagation()
    set_open(false)
    box.current.querySelector('button').focus()
  }

  return (
    <div className="page-save" ref={box} onKeyDown={press}>
      <button type="button" className="mnd-tool page-option" aria-expanded={open} title="Save this page as a file" onClick={() => { set_said(''); set_open(!open) }}>
        <Icon name="save" /><span>Export</span>
      </button>
      {open && <ul className="page-save-list">
        <li><button type="button" onClick={print}>PDF<small>Print it, or save it from the print window</small></button></li>
        <li><button type="button" onClick={slides}>PowerPoint<small>{said || 'A slide for each section'}</small></button></li>
      </ul>}
    </div>
  )
}


export default function PageOptions({ tabs, at, controls, onPick, save }) {
  /** `tabs` are those there is something in, `at` the one open, `save` whether the page can be a file. */
  return (
    <div className="page-options" role="group" aria-label="Page options">
      {tabs.map(tab => (
        <button key={tab} type="button" className="mnd-tool page-option" aria-expanded={at === tab} aria-controls={controls} title={SAYS[tab]} onClick={() => onPick(at === tab ? null : tab)}>
          <Icon name={tab} /><span>{NAMES[tab]}</span>
        </button>
      ))}
      {save && <Save />}
    </div>
  )
}
