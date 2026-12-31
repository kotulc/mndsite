/** **Statement**: large words that light up as they are read, and each illustration opening to the page's width after them. */
import { useMemo, useRef } from 'react'
import Words, { word_by_word } from './Words'
import { Visual } from './Visual'
import { clamp } from './formations.mjs'
import { useGlide, useRows } from './shared'
import styles from './landing.module.css'


export default function Statement({ parts, options, api }) {
  const root = useRef(null)
  useRows(root, api)
  const spelled = useMemo(() => parts.map(part => part.opening ? part.words : word_by_word(part.words)), [parts])
  useGlide(() => window.scrollY, (_, calm) => {
    const high = window.innerHeight
    for (const scene of root.current.children) {
      const box = scene.getBoundingClientRect()
      if (box.bottom < -high || box.top > high * 2) continue
      const words = scene.querySelectorAll('[data-word]')
      if (words.length) {
        const from = words[0].getBoundingClientRect().top
        const to = words[words.length - 1].getBoundingClientRect().bottom
        // All of them by the time the last is at the window's middle
        const read = calm ? 1 : clamp((high * .84 - from) / (to - from + high * .3))
        words.forEach((word, i) => { word.toggleAttribute('data-lit', i < read * words.length) })
      }
      const wide = scene.querySelector('[data-wide]')
      if (wide) wide.style.setProperty('--open', calm ? 1 : clamp((high - wide.getBoundingClientRect().top) / (high * .62)))
    }
  }, [parts], 60)
  return (
    <div className={styles.statement} ref={root} style={{ '--pace': options.pace }}>
      {parts.map((part, i) => (
        <section key={i} data-scene={i}>
          <Words part={part}>{spelled[i]}</Words>
          {part.section.show && <div data-wide=""><Visual item={part.section} options={options} /></div>}
        </section>
      ))}
    </div>
  )
}
