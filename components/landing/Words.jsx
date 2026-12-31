/** A section's words on a landing page: its label, its Markdown, and the pages it leads to as small cards with their pictures. */
import { Children, cloneElement, isValidElement } from 'react'
import { find_page } from '../SectionContext'
import { Way } from './Overlay'
import { at_site } from './shared'
import styles from './landing.module.css'


export function lined(words) {
  /** A section's Markdown, with each paragraph that holds nothing but links marked as a row of them. */
  const only_links = nodes => nodes.length > 0 && nodes.every(node => typeof node === 'string' ? !node.trim() : isValidElement(node) && node.props.href)
  return cloneElement(words, {}, Children.map(words.props.children, node =>
    isValidElement(node) && only_links(Children.toArray(node.props.children)) ? cloneElement(node, { className: styles.links }) : node))
}


export function word_by_word(node) {
  /** The same Markdown with each word in a span of its own, for words that light up as they are read. */
  if (typeof node === 'string') return node.split(/(\s+)/).map((word, i) => word.trim() ? <span key={i} data-word="">{word}</span> : word)
  if (Array.isArray(node)) return node.map((one, i) => <Fragmented key={i} node={one} />)
  if (!isValidElement(node) || node.props.className === styles.links || node.props.children == null) return node
  return cloneElement(node, {}, word_by_word(node.props.children))
}
const Fragmented = ({ node }) => word_by_word(node)


function See({ items }) {
  return <ul className={styles.see}>{items.map(({ url, title, text, image }) => {
    const page = /^\//.test(url) ? find_page(url) : undefined
    if (!page && !title) throw new Error(`a landing page's 'see' leads to ${url}, which is no page of the site: give it a 'title'`)
    const picture = image ?? page?.cover?.url
    const said = text ?? page?.desc
    return <li key={url}><Way to={url}>
      {picture && <img src={at_site(picture)} alt="" loading="lazy" />}
      <span><strong>{title ?? page.name}</strong>{said && <small>{said}</small>}</span>
    </Way></li>
  })}</ul>
}


export default function Words({ part, className = '', children }) {
  const { section, words, opening } = part
  return (
    <div className={`${styles.words} ${opening ? styles.opening : ''} ${className}`}>
      {section.label && <p className={styles.label}>{section.label}</p>}
      {children ?? words}
      {section.see && <See items={section.see} />}
    </div>
  )
}
