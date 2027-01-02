/** What there is to do with a page, at its right: what is said of it, what its list is narrowed by, and, where the page asks for it
 *  (`export: pdf`), the page as a PDF by the browser's own print. In line with the title where there is no sidebar. */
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


export default function PageOptions({ tabs, at, controls, onPick, save }) {
  /** `tabs` are those there is something in, `at` the one open, `save` whether the page can be a file. */
  return (
    <div className="page-options" role="group" aria-label="Page options">
      {save && <button type="button" className="mnd-tool page-option" title="Save this page as a PDF, from the print window" onClick={() => window.print()}>
        <Icon name="save" /><span>PDF</span>
      </button>}
      {tabs.map(tab => (
        <button key={tab} type="button" className="mnd-tool page-option" aria-expanded={at === tab} aria-controls={controls} title={SAYS[tab]} onClick={() => onPick(at === tab ? null : tab)}>
          <Icon name={tab} /><span>{NAMES[tab]}</span>
        </button>
      ))}
    </div>
  )
}
