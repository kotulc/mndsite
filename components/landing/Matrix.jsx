/** **Matrix**: a wall of every illustration, whose rows and columns open round the one being told of. */
import { useRef } from 'react'
import Words from './Words'
import { Visual } from './Visual'
import { clamp, mix, rested, smooth } from './formations.mjs'
import { useGlide, usePinned } from './shared'
import styles from './landing.module.css'

const LARGE = 9   // times as wide as the others


export default function Matrix({ parts, options, api }) {
  const wall = useRef(null)
  const told = useRef(null)
  const { holder, stage, where, focus } = usePinned(parts.length, api)
  const columns = Math.ceil(Math.sqrt(parts.length))
  const rows = Math.ceil(parts.length / columns)
  // There and back, so that the next is always beside
  const place = i => { const row = Math.floor(i / columns); return [row % 2 ? columns - 1 - i % columns : i % columns, row] }

  useGlide(() => rested(where(), .24), at => {
    const one = Math.floor(at)
    const [a, b, t] = [place(one), place(Math.min(one + 1, parts.length - 1)), smooth(at - one)]
    const tracks = (count, axis) => Array.from({ length: count }, (_, k) => 1 + (LARGE - 1) * mix(a[axis] === k ? 1 : 0, b[axis] === k ? 1 : 0, t))
    const [xs, ys] = [tracks(columns, 0), tracks(rows, 1)]
    const [w, h] = [wall.current.clientWidth, wall.current.clientHeight]
    const [sx, sy] = [xs.reduce((p, q) => p + q), ys.reduce((p, q) => p + q)]
    const full = [w * LARGE / (LARGE + columns - 1), h * LARGE / (LARGE + rows - 1)]
    ;[...wall.current.children].forEach((tile, i) => {
      const [c, r] = place(i)
      const [tw, th] = [w * xs[c] / sx, h * ys[r] / sy]
      const [x, y] = [xs, ys].map((all, axis) => all.slice(0, axis ? r : c).reduce((p, q) => p + q, 0) * (axis ? h / sy : w / sx))
      Object.assign(tile.style, { transform: `translate(${x}px, ${y}px)`, width: `${tw - 6}px`, height: `${th - 6}px` })
      const inner = tile.firstElementChild
      if (inner) Object.assign(inner.style, { width: `${full[0] - 6}px`, height: `${full[1] - 6}px`, transform: `translate(-50%, -50%) scale(${Math.min(1, Math.max(tw / full[0], th / full[1]) * 1.02)})` })
      tile.toggleAttribute('data-on', Math.round(at) === i)
    })
    ;[...told.current.children].forEach((words, i) => {
      const far = at - i
      const lit = clamp(1 - Math.abs(far) * 2.4)
      Object.assign(words.style, { opacity: lit, visibility: lit > .01 ? 'visible' : 'hidden', transform: `translateY(${-far * 60}px)` })
    })
  }, [parts], 80)

  return (
    <div className={styles.pinned} ref={holder} style={{ '--scenes': parts.length, '--pace': options.pace }} onFocus={focus}>
      <div className={`${styles.stage} ${styles.matrix}`} ref={stage}>
        <div ref={told} className={styles.told}>{parts.map((part, i) => <div key={i} data-scene={i}><Words part={part} /></div>)}</div>
        <div ref={wall} className={styles.wall}>{parts.map((part, i) => (
          <div key={i} className={styles.tile}>
            <div>{part.section.show && <Visual item={part.section} options={options} />}</div>
            <button type="button" tabIndex={-1} aria-label={part.section.title} onClick={() => api.current.go(i)} />
          </div>
        ))}</div>
      </div>
    </div>
  )
}
