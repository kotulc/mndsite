/** **Map**: every section has its place on one plane. Scrolling goes from each to the next, and in the end far enough back to see them all. */
import { useMemo, useRef } from 'react'
import Words from './Words'
import { Visual } from './Visual'
import { clamp, mix, rested, smooth, spiral } from './formations.mjs'
import { useGlide, usePinned } from './shared'
import styles from './landing.module.css'

const APART = 1.22


export default function Map({ parts, options, api }) {
  const plane = useRef(null)
  const road = useRef(null)
  // One more than there are sections: the last looks at all of them
  const { holder, stage, where, focus } = usePinned(parts.length + 1, api)
  const places = useMemo(() => { const usual = spiral(parts.length); return parts.map(({ section }, i) => section.at ?? usual[i]) }, [parts])
  const [xs, ys] = [0, 1].map(axis => places.map(place => place[axis]))
  const edge = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }

  useGlide(() => rested(where(), .22), at => {
    const [w, h] = [stage.current.clientWidth, stage.current.clientHeight]
    const all = parts.length
    const spot = i => i < all ? { x: places[i][0], y: places[i][1], z: 1 }
      : { x: edge.x + edge.w / 2, y: edge.y + edge.h / 2, z: Math.min(1 / (edge.w * APART + 1.12), 1 / (edge.h * APART + 1.36)) }
    const one = Math.min(Math.floor(at), all)
    const [a, b, t] = [spot(one), spot(Math.min(one + 1, all)), smooth(at - one)]
    // Back a little on the way, so that where one goes is seen before one is there
    const z = mix(a.z, b.z, t) * (1 - (one < all - 1 ? .42 : 0) * Math.sin(Math.PI * t))
    const [x, y] = [mix(a.x, b.x, t) * w * APART, mix(a.y, b.y, t) * h * APART]
    plane.current.style.transform = `translate(${w / 2 - x * z}px, ${h / 2 - y * z}px) scale(${z})`
    const back = clamp((.62 - z) / .2) * (at > all - 1 ? 1 : 0)
    plane.current.style.setProperty('--back', back)
    plane.current.toggleAttribute('data-back', back > .5)
    const [last, next] = [Math.min(Math.floor(at), all - 1), Math.min(Math.floor(at) + 1, all - 1)]
    road.current.setAttribute('points', [...places.slice(0, last + 1), [0, 1].map(k => mix(places[last][k], places[next][k], t))].join(' '))
    plane.current.querySelectorAll('[data-scene]').forEach((scene, i) => { scene.style.setProperty('--near', Math.max(back, clamp(1.15 - Math.abs(at - i)))) })
  }, [parts, places], 80)

  return (
    <div className={styles.pinned} ref={holder} style={{ '--scenes': parts.length + 1, '--pace': options.pace }} onFocus={focus}>
      <div className={`${styles.stage} ${styles.map}`} ref={stage}>
        <div className={styles.plane} ref={plane}>
          <svg viewBox={`${edge.x} ${edge.y} ${edge.w || 1} ${edge.h || 1}`} preserveAspectRatio="none" aria-hidden="true"
            style={{ left: `calc(${edge.x * APART} * var(--w))`, top: `calc(${edge.y * APART} * var(--h))`, width: `calc(${(edge.w || 1) * APART} * var(--w))`, height: `calc(${(edge.h || 1) * APART} * var(--h))` }}>
            <polyline points={places.join(' ')} />
            <polyline ref={road} />
          </svg>
          {parts.map((part, i) => (
            <section key={i} className={styles.station} data-scene={i} style={{ left: `calc(${places[i][0] * APART} * var(--w))`, top: `calc(${places[i][1] * APART} * var(--h))` }}>
              <div className={styles.panel}>
                <Words part={part} />
                {part.section.show && <Visual item={part.section} options={options} />}
              </div>
              <button type="button" className={styles.sign} tabIndex={-1} onClick={() => api.current.go(i)}><span>{part.section.label ?? part.section.title}</span></button>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
