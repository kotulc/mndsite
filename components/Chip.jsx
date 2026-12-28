import Link from 'next/link'

/**
 * Chip for page categories, tags, and keywords.
 * Used by TagList and consumer components; variant selects the chip-<variant> style in
 * styles/global.css. A `look` (`chip_look`) gives a label its own colour instead.
 */
export default function Chip({ label, variant = 'tag', tooltip, href, onClick, look, children }) {
  const Element = href ? Link : 'span'
  return (
    <Element href={href} onClick={onClick}
      className={`mnd-chip chip chip-${variant}${look?.className ?? ''}`}
      style={look?.style}
      data-tooltip={tooltip || undefined}
      tabIndex={tooltip && !href ? 0 : undefined}
      aria-label={tooltip ? `${label}. ${tooltip}` : undefined}
    >
      {children ?? label}
    </Element>
  )
}
