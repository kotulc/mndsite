/** One illustration by itself: its blocks come together the first time it is seen. On a landing page, and in any page as a `visual` block. */
import { useMemo, useRef } from 'react'
import Drawing from './Drawing'
import styles from './landing.module.css'

const ARRIVES = 1500   // milliseconds
const room = (w, h) => ({ x: 0, y: 0, w, h })
const USUAL = { colors: 'accent', blocks: 360 }


export function Visual({ item, options = USUAL, className }) {
  const scenes = useMemo(() => [item], [item])
  const holder = useRef(null)
  const come = useRef(0)
  const where = useRef(lapse => {
    if (come.current >= 1 || !holder.current) return come.current
    if (!come.current) {
      const box = holder.current.getBoundingClientRect()
      if (box.top > window.innerHeight * .86 || box.left > window.innerWidth * .8 || box.bottom < 0) return 0
    }
    return come.current = Math.min(1, come.current + (lapse || 1) / ARRIVES)
  })
  return (
    <div ref={holder} className={`${styles.visual} ${className ?? ''}`} data-show={item.show}>
      <Drawing scenes={scenes} where={where.current} from options={options} room={room} glide={0} hold={0} />
    </div>
  )
}


export default function Visuals({ items, colors = 'accent' }) {
  const options = useMemo(() => ({ ...USUAL, colors }), [colors])
  return items.map((item, i) => <Visual key={i} item={item} options={options} className={styles.inpage} />)
}
