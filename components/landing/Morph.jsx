/** **Morph**: one drawing stays while the words scroll past it, and becomes what each section shows. */
import { useMemo, useRef } from 'react'
import Drawing from './Drawing'
import Words from './Words'
import { PITCH } from './formations.mjs'
import { useRows } from './shared'
import styles from './landing.module.css'

const LOOSE = { show: 'loose' }

function room(width, height) {
  /** Beside the words, or above them on an upright window. `open` is all there is of it, on the lattice, for blocks with lines. */
  if (width < 900) return { x: 20, y: height * .06, w: width - 40, h: height * .36, open: { x: 0, y: PITCH, w: width, h: height * .3 } }
  const w = Math.min(width * .48, 820)
  const h = Math.min(height * .74, w * .8)
  return { x: width * .74 - w / 2, y: (height - h) / 2, w, h, open: { x: Math.ceil(width * .56 / PITCH) * PITCH, y: PITCH, w: width * .44 - PITCH, h: height - PITCH * 2 } }
}


export default function Morph({ parts, options, api }) {
  const root = useRef(null)
  const scenes = useMemo(() => parts.map(({ section }) => section.show ? section : LOOSE), [parts])
  const where = useRows(root, api, true)
  return (
    <div className={styles.morph} ref={root}>
      <div className={styles.stage}><Drawing scenes={scenes} where={where} options={options} room={room} /></div>
      <div className={styles.steps} style={{ '--pace': options.pace }}>
        {parts.map((part, i) => <section key={i} className={styles.step}><div data-scene={i}><Words part={part} /></div></section>)}
      </div>
    </div>
  )
}
