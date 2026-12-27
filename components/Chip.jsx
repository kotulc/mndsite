import Link from 'next/link'

/**
 * Pill chip for page categories, tags, and keywords.
 * Used by TagList and consumer components; variant selects the chip-<variant> style in
 * styles/global.css. A `colour` (from the site's colormap) outlines it in that colour instead.
 */
export default function Chip({ label, variant = 'tag', tooltip, href, colour, children }) {
  const Element = href ? Link : 'span'
  return (
    <Element href={href}
      className={`mnd-chip chip chip-${variant}${colour ? ' chip-mapped' : ''}`}
      style={colour ? { '--chip-map': colour } : undefined}
      data-tooltip={tooltip || undefined}
      tabIndex={tooltip && !href ? 0 : undefined}
      aria-label={tooltip ? `${label}. ${tooltip}` : undefined}
    >
      {children ?? label}
    </Element>
  )
}
