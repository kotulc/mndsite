/** Illustrations one after another in one place, `at` saying which: the blocks of each become the next. For a site's own components
 *  (`@mndsite/scenes`), in a box of the site's that has a size and a position. */
import { useEffect, useMemo, useRef, useState } from 'react'
import Drawing from './Drawing'
import { Pause } from './Bar'
import { Paused } from './shared'
import styles from './landing.module.css'

function room(width, height) {
  const [w, h] = [Math.min(width - 48, 640), height * .8]
  return { x: (width - w) / 2, y: (height - h) / 2, w, h }
}


export default function Scenes({ scenes, at, colors = 'accent', look, blocks = 360 }) {
  const [paused, setPaused] = useState(false)
  const options = useMemo(() => ({ colors, look, blocks }), [colors, look, blocks])
  const now = useRef(at)
  const where = useRef(() => now.current)
  useEffect(() => {
    now.current = at
    window.dispatchEvent(new Event('scroll'))   // a drawing looks where it is when the page scrolls
  }, [at])
  return (
    <Paused.Provider value={paused}>
      <Drawing scenes={scenes} where={where.current} options={options} room={room} glide={260} />
      <span className={styles.corner}><Pause {...{ paused, setPaused }} /></span>
    </Paused.Provider>
  )
}
