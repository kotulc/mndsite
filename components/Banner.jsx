/** A picture across the window over a page (`banner` in its frontmatter), with a few words on it. */
import { useSection } from './SectionContext'

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''


export default function Banner() {
  const { page } = useSection()
  if (!page?.banner) return null
  const { image, alt, lines, note } = page.banner
  return (
    <div className="site-banner">
      <img src={/^\/(?!\/)/.test(image) ? BASE + image : image} alt={alt} />
      {(lines.length > 0 || note) && <p className="site-frame">{lines.map(line => <span key={line}>{line}</span>)}{note && <small>{note}</small>}</p>}
    </div>
  )
}
