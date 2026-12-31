/** **Depth**: the sections stand one behind another, and scrolling goes through them, by way of the frames between. */
import { useEffect, useRef } from 'react'
import Words from './Words'
import { Visual } from './Visual'
import { clamp, mix, rested, smooth } from './formations.mjs'
import { css, palette, ramp } from './colors'
import { useGlide, usePinned } from './shared'
import styles from './landing.module.css'

const APART = 1.7    // from one section to the next, in distances from the eye to the window
const FRAMES = 5     // between two sections

// Each stands a little off the way, to one side and the other, so that the next is seen past it
const off = i => [[0, 0], [.22, -.1], [-.2, .12], [.16, .16], [-.24, -.12]][i % 5]
const way = at => { const one = Math.floor(at); const [a, b, t] = [off(one), off(one + 1), smooth(at - one)]; return [mix(a[0], b[0], t), mix(a[1], b[1], t)] }


export default function Depth({ parts, options, api }) {
  const tunnel = useRef(null)
  const colours = useRef(null)
  const { holder, stage, where, focus } = usePinned(parts.length, api)
  const run = useGlide(() => rested(where(), .2), at => {
    const [w, h] = [stage.current.clientWidth, stage.current.clientHeight]
    const eye = way(at)
    // How large something this far ahead is, and where its middle is
    const seen = place => { const size = 1 / Math.max(.05, 1 + (place - at) * APART); const [x, y] = way(place); return { size, x: (x - eye[0]) * w * size, y: (y - eye[1]) * h * size } }

    stage.current.querySelectorAll('[data-scene]').forEach((section, i) => {
      const ahead = i - at
      const lit = ahead < 0 ? clamp(1 + ahead * 3.2) : clamp(1 - ahead * 1.1)
      const { size, x, y } = seen(i)
      section.style.opacity = lit
      section.style.visibility = lit > .01 ? 'visible' : 'hidden'
      section.style.transform = `translate(${x}px, ${y}px) scale(${size})`
    })

    const surface = tunnel.current
    const ctx = surface.getContext('2d')
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    if (surface.width !== Math.round(w * ratio) || surface.height !== Math.round(h * ratio)) { surface.width = Math.round(w * ratio); surface.height = Math.round(h * ratio) }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.clearRect(0, 0, w, h)
    const look = colours.current ??= palette(stage.current, options.colors)
    // The frames are for the way: they stand back where there is something to read
    const going = .1 + .9 * Math.sin(Math.PI * (at % 1))
    for (let k = Math.max(0, Math.floor((at - .5) * FRAMES)); k < (at + 3.4) * FRAMES; k++) {
      const place = (k + .5) / FRAMES
      const { size, x, y } = seen(place)
      if (size > 6) continue
      ctx.globalAlpha = going * (place < at ? clamp(1 - (at - place) * 1.6) : clamp(1.05 - (place - at) * .32))
      ctx.strokeStyle = css(ramp(look, (k % (FRAMES * 2)) / (FRAMES * 2 - 1)))
      ctx.lineWidth = Math.max(1, 2 * size)
      ctx.strokeRect(w / 2 + x - w * size / 2, h / 2 + y - h * size / 2, w * size, h * size)
    }
  }, [parts, options.colors])

  useEffect(() => {
    const again = () => { colours.current = null; run.current() }
    again()
    const themed = new MutationObserver(again)
    themed.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] })
    return () => themed.disconnect()
  }, [options.colors])

  return (
    <div className={styles.pinned} ref={holder} style={{ '--scenes': parts.length, '--pace': options.pace }} onFocus={focus}>
      <div className={`${styles.stage} ${styles.depth}`} ref={stage}>
        <canvas ref={tunnel} aria-hidden="true" />
        {parts.map((part, i) => (
          <section key={i} data-scene={i}>
            <div className={styles.panel}>
              <Words part={part} />
              {part.section.show && <Visual item={part.section} options={options} />}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
