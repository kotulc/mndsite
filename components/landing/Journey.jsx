/** **Journey**: scrolling goes across a land of columns, from one section to the next, with someone on the way over it. */
import { useEffect, useRef } from 'react'
import Words from './Words'
import { Visual } from './Visual'
import { clamp, heights_of, noise, rested } from './formations.mjs'
import { blend, css, palette, ramp } from './colors'
import { useGlide, usePinned } from './shared'
import styles from './landing.module.css'

const STEP = 16


export default function Journey({ parts, options, api }) {
  const track = useRef(null)
  const land = useRef(null)
  const colours = useRef(null)
  const { holder, stage, where, focus } = usePinned(parts.length, api)
  const given = parts.some(({ section }) => section.height != null) ? parts.map(({ section }) => section.height ?? .4) : null

  const run = useGlide(() => rested(where(), .16), (at, calm) => {
    const width = stage.current.clientWidth
    const x = at * width
    track.current.style.transform = `translate3d(${-x}px, 0, 0)`
    ;[...track.current.children].forEach((panel, i) => { panel.style.visibility = Math.abs(i - at) < 1.05 ? 'visible' : 'hidden' })
    const surface = land.current
    const ctx = surface.getContext('2d')
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    const [w, h] = [surface.clientWidth, surface.clientHeight]
    if (surface.width !== Math.round(w * ratio) || surface.height !== Math.round(h * ratio)) { surface.width = Math.round(w * ratio); surface.height = Math.round(h * ratio) }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.clearRect(0, 0, w, h)
    const look = colours.current ??= palette(stage.current, options.colors)
    const across = Math.ceil(parts.length * width / STEP) + 1
    const walker = w * (w < 900 ? .5 : .3)

    // Far off, slower, and only a shape
    const far = heights_of(null, across)
    ctx.fillStyle = css(look.raised)
    for (let i = Math.floor(x * .35 / STEP / 2); i * STEP * 2 - x * .35 < w; i++) {
      const top = far[(i * 3) % across]
      ctx.fillRect(Math.round(i * STEP * 2 - x * .35), h * (.62 - top * .55), STEP * 2 - 2, h)
    }
    // Hills of its own on the way up and down between the sections
    const tops = heights_of(given, across).map((top, i) => clamp(top * .62 + .2 + .15 * Math.sin(i * .13) + .1 * Math.sin(i * .047 + 1) + .05 * Math.sin(i * .41)))
    const lift = top => h * (.98 - top * .84)
    for (let i = Math.max(0, Math.floor(x / STEP)); i < across && i * STEP - x < w; i++) {
      const left = i * STEP - x
      // Behind the walker the land is known, and in color
      const known = clamp((walker - left) / 120 + .5)
      ctx.fillStyle = css(blend(look.line, ramp(look, tops[i] * .8 + noise(i, 1, 0) * .2), known))
      ctx.fillRect(left, lift(tops[i]), STEP - 2, h)
    }
    const under = Math.max(0, Math.min(across - 1, Math.floor((x + walker) / STEP)))
    ctx.fillStyle = css(look.ink)
    ctx.fillRect(Math.round(under * STEP - x), lift(tops[under]) - STEP, STEP - 2, STEP - 2)
  }, [parts, options.colors])

  useEffect(() => {
    colours.current = null
    run.current()
    const themed = new MutationObserver(() => { colours.current = null; run.current() })
    themed.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] })
    return () => themed.disconnect()
  }, [options.colors])

  return (
    <div className={styles.pinned} ref={holder} style={{ '--scenes': parts.length, '--pace': options.pace }} onFocus={focus}>
      <div className={`${styles.stage} ${styles.journey}`} ref={stage}>
        <canvas ref={land} aria-hidden="true" />
        <div className={styles.track} ref={track}>{parts.map((part, i) => (
          <section key={i} className={styles.panel} data-scene={i}>
            <Words part={part} />
            {part.section.show && <Visual item={part.section} options={options} />}
          </section>
        ))}</div>
      </div>
    </div>
  )
}
