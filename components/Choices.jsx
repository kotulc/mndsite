/** A sidebar block to pick one of several from, on the Feed and the Pages listing alike: `of` lists `[key, name, count]`. */
import Block from './Block'


export default function Choices({ name, of, held, pick }) {
  if (!of.length) return null
  return <Block name={name}><ul className="mnd-rows">{of.map(([key, title, n]) => <li key={key}>
    <button type="button" aria-pressed={held === key} onClick={() => pick(key)}><span>{title}</span><span className="mnd-count">{n}</span></button>
  </li>)}</ul></Block>
}
