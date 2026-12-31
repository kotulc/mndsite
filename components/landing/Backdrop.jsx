/** What is behind a landing page (`landing.backdrop`): crosses on a lattice, a grid, or a field of cells. Those near the pointer light up. */
import { useEffect, useRef } from 'react'
import { PITCH, noise } from './formations.mjs'
import { css, palette, ramp } from './colors'
import { calm_query, usePaused } from './shared'
import styles from './landing.module.css'


export default function Backdrop({ kind, colors }) {
  const canvas = useRef(null)
  const paused = usePaused()
  useEffect(() => {
    if (kind === 'none') return
    const surface = canvas.current
    const ctx = surface.getContext('2d')
    const still = paused || calm_query().matches
    const pointer = { x: -1e4, y: -1e4 }
    let colours = palette(surface.parentElement, colors)
    let [width, height, frame, drawn] = [0, 0, 0, 0]

    function draw(now) {
      frame = 0
      drawn = now
      ctx.clearRect(0, 0, width, height)
      ctx.fillStyle = css(colours.line)
      if (kind === 'lattice') for (let x = PITCH * 2; x < width; x += PITCH * 4) for (let y = PITCH * 2; y < height; y += PITCH * 4) { ctx.fillRect(x - 3, y, 7, 1); ctx.fillRect(x, y - 3, 1, 7) }
      if (kind === 'grid') {
        ctx.globalAlpha = .5
        for (let x = 0; x < width; x += PITCH * 2) ctx.fillRect(x, 0, 1, height)
        for (let y = 0; y < height; y += PITCH * 2) ctx.fillRect(0, y, width, 1)
      }
      if (kind === 'field') for (let x = 0; x * PITCH < width; x++) for (let y = 0; y * PITCH < height; y++) {
        const value = noise(x, y, still ? 0 : now * .35)
        if (value < .62) continue
        ctx.globalAlpha = (value - .62) * .3
        ctx.fillStyle = css(ramp(colours, value))
        ctx.fillRect(x * PITCH, y * PITCH, PITCH - 2, PITCH - 2)
      }
      const [px, py] = [Math.floor(pointer.x / PITCH), Math.floor(pointer.y / PITCH)]
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
        const lit = 4 - Math.abs(i) - Math.abs(j)
        if (lit <= 0) continue
        ctx.globalAlpha = lit * .05
        ctx.fillStyle = css(ramp(colours, lit / 4))
        ctx.fillRect((px + i) * PITCH + 1, (py + j) * PITCH + 1, PITCH - 2, PITCH - 2)
      }
      ctx.globalAlpha = 1
    }
    const ask = () => { if (!frame && !document.hidden) frame = requestAnimationFrame(draw) }
    const size = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      width = surface.clientWidth; height = surface.clientHeight
      surface.width = width * ratio; surface.height = height * ratio
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ask()
    }
    const point = event => {
      if (event.pointerType !== 'mouse') return
      const box = surface.getBoundingClientRect()
      pointer.x = event.clientX - box.left; pointer.y = event.clientY - box.top
      ask()
    }
    // The field changes slowly: eight times a second will do
    const timer = kind === 'field' && !still && setInterval(ask, 120)
    const resized = new ResizeObserver(size)
    resized.observe(surface)
    const themed = new MutationObserver(() => { colours = palette(surface.parentElement, colors); ask() })
    themed.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] })
    window.addEventListener('pointermove', point, { passive: true })
    return () => { cancelAnimationFrame(frame); clearInterval(timer); resized.disconnect(); themed.disconnect(); window.removeEventListener('pointermove', point) }
  }, [kind, colors, paused])
  if (kind === 'none') return null
  return <div className={styles.backdrop} aria-hidden="true"><canvas ref={canvas} /></div>
}
